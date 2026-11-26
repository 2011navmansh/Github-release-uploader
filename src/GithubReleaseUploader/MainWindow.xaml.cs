using GithubReleaseUploader.Models;
using GithubReleaseUploader.Views;
using Microsoft.UI.Xaml;

namespace GithubReleaseUploader;

/// <summary>Hosts the login view first, then the app shell.</summary>
public sealed partial class MainWindow : Window
{
    public MainWindow()
    {
        InitializeComponent();

        try
        {
            string iconPath = Path.Combine(AppContext.BaseDirectory, "Icons", "GitHub Release Uploader Logo.ico");
            if (File.Exists(iconPath))
                AppWindow.SetIcon(iconPath);
        }
        catch
        {
            // Some Windows versions ignore custom window icons.
        }
    }

    private void RootView_LoggedIn(object? sender, AuthSession session)
    {
        var shell = new ShellView(session);
        shell.LoggedOut += Shell_LoggedOut;
        shell.LoggedOutAfterSwitch += (_, next) => RootView_LoggedIn(this, next);
        RootContent.Content = shell;
    }

    private void Shell_LoggedOut(object? sender, EventArgs e)
    {
        var login = new LoginView();
        login.LoggedIn += RootView_LoggedIn;
        RootContent.Content = login;
    }
}
