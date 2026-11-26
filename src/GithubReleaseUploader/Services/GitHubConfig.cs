using System.Text.Json;

namespace GithubReleaseUploader.Services;

/// <summary>
/// OAuth app settings. Create an OAuth App at github.com/settings/developers,
/// put its client ID in oauth.json beside the app, and set the callback URL to
/// http://127.0.0.1. The GITHUB_OAUTH_CLIENT_ID environment variable wins.
/// </summary>
public static class GitHubConfig
{
    private static readonly string FilePath = Path.Combine(AppContext.BaseDirectory, "oauth.json");

    public static string ClientId { get; set; } = LoadClientId();

    public const string RedirectUriBase = "http://127.0.0.1";
    public const string Scopes = "repo";

    /// <summary>Persists a client ID beside the executable, best effort.</summary>
    public static void SaveClientId(string clientId)
    {
        ClientId = clientId.Trim();
        try
        {
            File.WriteAllText(FilePath, JsonSerializer.Serialize(new { ClientId }));
        }
        catch
        {
            // In-memory value still works for this session.
        }
    }

    private static string LoadClientId()
    {
        string fromEnvironment = Environment.GetEnvironmentVariable("GITHUB_OAUTH_CLIENT_ID") ?? "";
        if (!string.IsNullOrWhiteSpace(fromEnvironment))
            return fromEnvironment.Trim();

        try
        {
            if (File.Exists(FilePath))
            {
                using var document = JsonDocument.Parse(File.ReadAllText(FilePath));
                if (document.RootElement.TryGetProperty("ClientId", out var value))
                    return value.GetString()?.Trim() ?? "";
            }
        }
        catch
        {
            // Fall through to the built-in client ID.
        }

        // Public client ID used by GitHub CLI, so device login works out of the box.
        return "178c6fc778ccc68e1d6a";
    }
}
