namespace GithubReleaseUploader.Models;

/// <summary>A file selected for upload, shown in the setup dialog.</summary>
public sealed record DroppedFile(string FilePath, string FileName, string SizeText);
