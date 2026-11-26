using System.Text.Json;
using GithubReleaseUploader.Models;

namespace GithubReleaseUploader.Services;

/// <summary>
/// Stores saved accounts in LocalApplicationData/accounts.json.
/// The JSON shape is unchanged from the original app.
/// </summary>
public sealed class AccountStore
{
    private static readonly string DirectoryPath = Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
        "GithubReleaseUploader");

    private static readonly string FilePath = Path.Combine(DirectoryPath, "accounts.json");

    public List<SavedAccount> Accounts { get; private set; } = new();

    public AccountStore() => Load();

    public void Add(AuthSession session, string login)
    {
        if (Accounts.Any(account => account.Token == session.Token))
            return;

        Accounts.Add(new SavedAccount(session.Method, login, session.Token, DateTimeOffset.UtcNow));
        Save();
    }

    public void Remove(SavedAccount account)
    {
        Accounts.Remove(account);
        Save();
    }

    private void Load()
    {
        try
        {
            if (File.Exists(FilePath))
                Accounts = JsonSerializer.Deserialize<List<SavedAccount>>(File.ReadAllText(FilePath))
                           ?? new List<SavedAccount>();
        }
        catch
        {
            Accounts = new List<SavedAccount>();
        }
    }

    private void Save()
    {
        try
        {
            Directory.CreateDirectory(DirectoryPath);
            File.WriteAllText(FilePath, JsonSerializer.Serialize(Accounts, JsonOptions));
        }
        catch
        {
            // Saving is best effort; the app remains usable.
        }
    }

    private static readonly JsonSerializerOptions JsonOptions = new() { WriteIndented = true };
}
