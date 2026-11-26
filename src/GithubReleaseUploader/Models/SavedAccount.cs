namespace GithubReleaseUploader.Models;

/// <summary>A saved GitHub login. Serialized as-is in accounts.json.</summary>
public sealed record SavedAccount(string Method, string Login, string Token, DateTimeOffset AddedAt)
{
    public string DisplayName => string.IsNullOrWhiteSpace(Login) ? Method : $"{Login}  ·  {Method}";
}
