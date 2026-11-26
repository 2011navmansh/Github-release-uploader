using Microsoft.Win32;

namespace GithubReleaseUploader.Services;

/// <summary>Adds or removes the app from the current user's Run key.</summary>
public static class StartupService
{
    private const string KeyName = "GithubReleaseUploader";
    private const string RunKey = @"Software\Microsoft\Windows\CurrentVersion\Run";

    public static void SetEnabled(bool enabled)
    {
        try
        {
            using var key = Registry.CurrentUser.OpenSubKey(RunKey, true);
            if (key is null)
                return;

            if (enabled)
                key.SetValue(KeyName, $"\"{Environment.ProcessPath}\"");
            else
                key.DeleteValue(KeyName, false);
        }
        catch
        {
            // Registry access can be blocked by policy.
        }
    }
}
