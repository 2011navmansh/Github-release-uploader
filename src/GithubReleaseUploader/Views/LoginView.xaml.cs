using GithubReleaseUploader.Models;
using GithubReleaseUploader.Services;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Media;
using Windows.ApplicationModel.DataTransfer;
using Windows.System;

namespace GithubReleaseUploader.Views;

public sealed partial class LoginView : UserControl
{
    public event EventHandler<AuthSession>? LoggedIn;

    private readonly GitHubAuthService _auth = new();
    private readonly AccountStore _accounts = new();
    private CancellationTokenSource? _signInCancellation;
    private DeviceCodeResponse? _deviceCode;
    private string? _authorizationUrl;
    private bool _isSigningIn;

    public LoginView()
    {
        InitializeComponent();
        Loaded += (_, _) => RefreshSavedAccounts();
        Unloaded += (_, _) => _signInCancellation?.Cancel();
        BrowserOption.IsChecked = true;
        UpdateMethodUI();
    }

    private string SelectedMethod =>
        TokenOption.IsChecked == true ? "token"
        : CodeOption.IsChecked == true ? "code"
        : "browser";

    private void UpdateMethodUI()
    {
        if (_isSigningIn)
            return;

        string method = SelectedMethod;
        ClientIdPanel.Visibility = method == "token" ? Visibility.Collapsed : Visibility.Visible;
        TokenBox.Visibility = method == "token" ? Visibility.Visible : Visibility.Collapsed;
        LoginButton.Content = method switch
        {
            "token" => "Sign in with token",
            "code" => "Get a device code",
            _ => "Continue in browser"
        };
        SetStatus(method switch
        {
            "token" => "Paste a token with repo scope, then sign in.",
            "code" => "GitHub will show a code to enter on its site.",
            _ => "Approve access in GitHub, then return here."
        });
    }

    private void SetMethodSelectorEnabled(bool enabled)
    {
        BrowserOption.IsEnabled = enabled;
        CodeOption.IsEnabled = enabled;
        TokenOption.IsEnabled = enabled;
    }

    private void MethodSelection_Changed(object sender, RoutedEventArgs e) => UpdateMethodUI();

    private void RefreshSavedAccounts()
    {
        SavedAccountsList.ItemsSource = _accounts.Accounts;
        SavedAccountsPanel.Visibility = _accounts.Accounts.Count > 0 ? Visibility.Visible : Visibility.Collapsed;
    }

    private void SetStatus(string message, bool isError = false)
    {
        StatusText.Text = message;
        StatusText.Foreground = isError
            ? (Brush)Application.Current.Resources["DangerBrush"]
            : (Brush)Application.Current.Resources["AppTextSecondaryBrush"];
    }

    private async void LoginButton_Click(object sender, RoutedEventArgs e)
    {
        string method = SelectedMethod;
        string clientId = ClientIdBox.Text.Trim();
        if (method != "token" && clientId.Length > 0)
            GitHubConfig.SaveClientId(clientId);

        _signInCancellation?.Dispose();
        _signInCancellation = new CancellationTokenSource();
        CancellationToken cancellationToken = _signInCancellation.Token;

        _isSigningIn = true;
        _deviceCode = null;
        _authorizationUrl = null;
        DevicePanel.Visibility = Visibility.Collapsed;
        SetMethodSelectorEnabled(false);
        LoginButton.IsEnabled = false;
        CancelButton.Visibility = Visibility.Visible;
        CancelButton.IsEnabled = true;
        ManualLinkButton.Visibility = Visibility.Collapsed;

        SetStatus(method switch
        {
            "token" => "Checking token...",
            "code" => "Requesting a device code...",
            _ => "Opening GitHub in your browser..."
        });

        try
        {
            AuthSession session = method switch
            {
                "token" => await _auth.LoginWithTokenAsync(TokenBox.Password, cancellationToken),
                "code" => await _auth.LoginWithDeviceAsync(ShowDeviceCode, cancellationToken),
                _ => await _auth.LoginWithBrowserAsync(ShowAuthorizationUrl, cancellationToken)
            };

            _accounts.Add(session, session.Login);
            SetStatus("Signed in as " + session.Login + ".");
            LoggedIn?.Invoke(this, session);
        }
        catch (OperationCanceledException) when (cancellationToken.IsCancellationRequested)
        {
            SetStatus("Sign-in cancelled. Nothing was changed.");
        }
        catch (Exception ex)
        {
            SetStatus("Sign-in failed: " + ex.Message, isError: true);
        }
        finally
        {
            EndSignIn();
        }
    }

    private void EndSignIn()
    {
        _isSigningIn = false;
        SetMethodSelectorEnabled(true);
        LoginButton.IsEnabled = true;
        CancelButton.Visibility = Visibility.Collapsed;
        ManualLinkButton.Visibility = Visibility.Collapsed;
        DevicePanel.Visibility = Visibility.Collapsed;
        _signInCancellation?.Dispose();
        _signInCancellation = null;
    }

    private void ShowAuthorizationUrl(string url)
        => DispatcherQueue.TryEnqueue(() =>
        {
            _authorizationUrl = url;
            ManualLinkButton.Visibility = Visibility.Visible;
            SetStatus("Approve access in the browser, then return here. Use the link below if the browser did not open.");
        });

    private void ShowDeviceCode(DeviceCodeResponse code)
        => DispatcherQueue.TryEnqueue(() =>
        {
            _deviceCode = code;
            UserCodeText.Text = code.UserCode;
            DevicePanel.Visibility = Visibility.Visible;
            SetStatus("Enter this code on GitHub, then return here.");
        });

    private void CancelButton_Click(object sender, RoutedEventArgs e)
    {
        CancelButton.IsEnabled = false;
        SetStatus("Cancelling sign-in...");
        _signInCancellation?.Cancel();
    }

    private void CopyCode_Click(object sender, RoutedEventArgs e)
    {
        if (_deviceCode is null)
            return;

        try
        {
            var package = new DataPackage();
            package.SetText(_deviceCode.UserCode);
            Clipboard.SetContent(package);
            SetStatus("Code copied. Paste it on GitHub and continue.");
        }
        catch (Exception)
        {
            SetStatus("Could not copy the code. Select it and copy it manually.", isError: true);
        }
    }

    private void UseSavedAccount_Click(object sender, RoutedEventArgs e)
    {
        if (((Button)sender).DataContext is SavedAccount account)
            LoggedIn?.Invoke(this, new AuthSession(account.Method, account.Token, account.Login));
    }

    private async void OpenVerification_Click(object sender, RoutedEventArgs e)
    {
        if (_deviceCode is null)
            return;

        try
        {
            await Launcher.LaunchUriAsync(new Uri(_deviceCode.VerificationUri));
        }
        catch (Exception ex)
        {
            SetStatus("Could not open GitHub: " + ex.Message, isError: true);
        }
    }

    private async void ManualLinkButton_Click(object sender, RoutedEventArgs e)
    {
        string? url = _authorizationUrl ?? GitHubAuthService.LastAuthorizationUrl;
        if (string.IsNullOrEmpty(url))
        {
            SetStatus("The authorization link is no longer available. Start again.", isError: true);
            return;
        }

        try
        {
            await Launcher.LaunchUriAsync(new Uri(url));
        }
        catch (Exception ex)
        {
            SetStatus("Could not open the browser: " + ex.Message, isError: true);
        }
    }
}
