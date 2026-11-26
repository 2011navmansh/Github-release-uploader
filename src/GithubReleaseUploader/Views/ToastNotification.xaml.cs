using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using Windows.ApplicationModel.DataTransfer;

namespace GithubReleaseUploader.Views;

/// <summary>In-app notification with an optional copy-link action.</summary>
public sealed partial class ToastNotification : UserControl
{
    private readonly string? _link;

    public ToastNotification(string title, string message, string? link = null)
    {
        InitializeComponent();
        TitleText.Text = title;
        MessageText.Text = message;
        _link = link;
        CopyButton.Visibility = link is null ? Visibility.Collapsed : Visibility.Visible;
    }

    public event EventHandler? Dismissed;

    private void Close_Click(object sender, RoutedEventArgs e)
        => Dismissed?.Invoke(this, EventArgs.Empty);

    private void Copy_Click(object sender, RoutedEventArgs e)
    {
        if (_link is null)
            return;

        var package = new DataPackage();
        package.SetText(_link);
        Clipboard.SetContent(package);
    }
}
