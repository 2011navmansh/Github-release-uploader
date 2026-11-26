namespace GithubReleaseUploader.Models;

public enum UploadStatus
{
    Queued,
    Uploading,
    Completed,
    Canceled,
    Paused,
    Failed
}
