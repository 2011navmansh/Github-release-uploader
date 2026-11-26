namespace GithubReleaseUploader.Models;

/// <summary>The active GitHub sign-in session.</summary>
public sealed record AuthSession(string Method, string Token = "", string Login = "");
