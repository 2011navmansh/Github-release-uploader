using GithubReleaseUploader.Models;
using GithubReleaseUploader.Services;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using Windows.ApplicationModel.DataTransfer;
using Windows.System;

namespace GithubReleaseUploader.Views;

/// <summary>First-run view with the Login button and saved accounts.</summary>
public sealed partial class LoginView : UserControl
{
    public event EventHandler<AuthSession>? LoggedIn;

    private readonly GitHubAuthService _auth = new();
    private readonly AccountStore _accounts = new();
    private DeviceCodeResponse? _deviceCode;

    public LoginView()
    {
        InitializeComponent();
        Loaded += (_, _) => RefreshSavedAccounts();
    }

    private void RefreshSavedAccounts()
    {
        SavedAccountsList.ItemsSource = _accounts.Accounts;
        SavedAccountsPanel.Visibility = _accounts.Accounts.Count > 0 ? Visibility.Visible : Visibility.Collapsed;
    }

    private async void LoginButton_Click(object sender, RoutedEventArgs e)
    {
        var dialog = new LoginDialog
        {
            XamlRoot = XamlRoot,
            PrimaryButtonText = "Sign in",
            CloseButtonText = "Cancel",
            DefaultButton = ContentDialogButton.Primary
        };

        var result = await dialog.ShowAsync();
        if (result != ContentDialogResult.Primary)
            return;

        if (!string.IsNullOrWhiteSpace(dialog.ClientId))
            GitHubConfig.SaveClientId(dialog.ClientId);

        LoginButton.IsEnabled = false;
        StatusText.Text = "Signing in...";

        try
        {
            AuthSession session = dialog.SelectedMethodKey == "token"
                ? await _auth.LoginWithTokenAsync(dialog.Token)
                : await StartDeviceLoginAsync();

            _accounts.Add(session, session.Login);
            StatusText.Text = "Signed in with " + session.Method;
            DevicePanel.Visibility = Visibility.Collapsed;
            LoggedIn?.Invoke(this, session);
        }
        catch (Exception ex)
        {
            StatusText.Text = "Login failed: " + ex.Message;
        }
        finally
        {
            LoginButton.IsEnabled = true;
        }
    }

    private Task<AuthSession> StartDeviceLoginAsync()
        => _auth.LoginWithDeviceAsync(code =>
        {
            _deviceCode = code;
            UserCodeText.Text = code.UserCode;
            DevicePanel.Visibility = Visibility.Visible;
            StatusText.Text = "Waiting for approval on GitHub...";
        });

    private void CopyCode_Click(object sender, RoutedEventArgs e)
    {
        if (_deviceCode is null)
            return;

        var package = new DataPackage();
        package.SetText(_deviceCode.UserCode);
        Clipboard.SetContent(package);
        StatusText.Text = "Code copied. Paste it on GitHub and continue.";
    }

    private void UseSavedAccount_Click(object sender, RoutedEventArgs e)
    {
        if (((Button)sender).DataContext is SavedAccount account)
            LoggedIn?.Invoke(this, new AuthSession(account.Method, account.Token, account.Login));
    }

    private async void OpenVerification_Click(object sender, RoutedEventArgs e)
    {
        if (_deviceCode is not null)
            await Launcher.LaunchUriAsync(new Uri(_deviceCode.VerificationUri));
    }
}
