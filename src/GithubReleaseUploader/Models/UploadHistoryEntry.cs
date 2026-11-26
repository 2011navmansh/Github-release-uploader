namespace GithubReleaseUploader.Models;

/// <summary>
/// A completed or failed upload kept on disk. This is a new, separate file
/// (uploads.json); accounts.json and settings.json keep their original shape.
/// </summary>
public sealed class UploadHistoryEntry
{
    public string FilePath { get; set; } = "";
    public string FileName { get; set; } = "";
    public string TagName { get; set; } = "";
    public string ReleaseTitle { get; set; } = "";
    public string Repository { get; set; } = "";
    public long FileSizeBytes { get; set; }
    public double Progress { get; set; }
    public UploadStatus Status { get; set; }
    public string ErrorMessage { get; set; } = "";
    public DateTimeOffset FinishedAt { get; set; } = DateTimeOffset.UtcNow;
}
