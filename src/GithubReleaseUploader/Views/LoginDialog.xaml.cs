using GithubReleaseUploader.Services;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Media;

namespace GithubReleaseUploader.Views;

/// <summary>Sign-in options shown from the Login button.</summary>
public sealed partial class LoginDialog : ContentDialog
{
    public LoginDialog()
    {
        InitializeComponent();
        if (!GitHubConfig.ClientId.StartsWith("YOUR_"))
            ClientIdBox.Text = GitHubConfig.ClientId;

        Loaded += (_, _) =>
        {
            if (GetTemplateChild("PrimaryButton") is Button primary)
            {
                primary.Background = (Brush)Application.Current.Resources["AppAccentBrush"];
                primary.Foreground = new SolidColorBrush(Windows.UI.Color.FromArgb(255, 255, 255, 255));
                primary.CornerRadius = new CornerRadius(8);
            }
        };
    }

    public string SelectedMethodKey =>
        TokenOption.IsChecked == true ? "token"
        : CodeOption.IsChecked == true ? "code"
        : "browser";

    public string Token => TokenBox.Password.Trim();

    public string ClientId => ClientIdBox.Text.Trim();
}
