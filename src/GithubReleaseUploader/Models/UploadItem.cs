namespace GithubReleaseUploader.Models;

/// <summary>
/// One file being uploaded. Holds live progress, speed, remaining data and ETA,
/// and can be rebuilt from a persisted history entry.
/// </summary>
public sealed class UploadItem : ObservableObject
{
    private double _progress;
    private UploadStatus _status = UploadStatus.Queued;
    private string _speedText = "0 B/s";
    private string _remainingText = "0 B";
    private string _etaText = "";
    private string _errorMessage = "";

    public UploadItem(string filePath, string tagName, string releaseTitle, string repository = "owner/repo")
    {
        FilePath = filePath;
        FileName = Path.GetFileName(filePath);
        FileSizeBytes = new FileInfo(filePath).Length;
        TagName = tagName;
        ReleaseTitle = releaseTitle;
        Repository = repository;
    }

    private UploadItem()
    {
    }

    public static UploadItem FromHistory(UploadHistoryEntry entry) => new()
    {
        FilePath = entry.FilePath,
        FileName = entry.FileName,
        FileSizeBytes = entry.FileSizeBytes,
        TagName = entry.TagName,
        ReleaseTitle = entry.ReleaseTitle,
        Repository = entry.Repository,
        Progress = entry.Progress,
        Status = entry.Status,
        ErrorMessage = entry.ErrorMessage
    };

    public string FilePath { get; private init; } = "";
    public string FileName { get; private init; } = "";
    public long FileSizeBytes { get; private init; }
    public string TagName { get; private init; } = "";
    public string ReleaseTitle { get; private init; } = "";
    public string Repository { get; private init; } = "owner/repo";

    public string SizeText => FormatSize(FileSizeBytes);

    public string DirectLink =>
        $"https://github.com/{Repository}/releases/download/{Uri.EscapeDataString(TagName)}/{Uri.EscapeDataString(FileName)}";

    public string TagLink =>
        $"https://github.com/{Repository}/releases/tag/{Uri.EscapeDataString(TagName)}";

    public double Progress
    {
        get => _progress;
        set => SetProperty(ref _progress, value);
    }

    public UploadStatus Status
    {
        get => _status;
        set
        {
            if (!SetProperty(ref _status, value))
                return;

            OnPropertyChanged(nameof(StatusText));
            OnPropertyChanged(nameof(IsCompleted));
            OnPropertyChanged(nameof(IsFailed));
            OnPropertyChanged(nameof(CanCancel));
            OnPropertyChanged(nameof(CanPause));
            OnPropertyChanged(nameof(CanResume));
            OnPropertyChanged(nameof(CanRetry));
        }
    }

    public bool IsCompleted => Status == UploadStatus.Completed;
    public bool IsFailed => Status == UploadStatus.Failed;
    public bool CanCancel => Status is UploadStatus.Queued or UploadStatus.Uploading;
    public bool CanPause => Status is UploadStatus.Queued or UploadStatus.Uploading;
    public bool CanResume => Status is UploadStatus.Paused or UploadStatus.Canceled;
    public bool CanRetry => Status == UploadStatus.Failed;

    public bool PauseRequested { get; set; }

    public string ErrorMessage
    {
        get => _errorMessage;
        set => SetProperty(ref _errorMessage, value);
    }

    public string StatusText => _status switch
    {
        UploadStatus.Queued => "Queued",
        UploadStatus.Uploading => "Uploading",
        UploadStatus.Completed => "Completed",
        UploadStatus.Canceled => "Canceled",
        UploadStatus.Paused => "Paused",
        UploadStatus.Failed => "Failed",
        _ => ""
    };

    public double BytesPerSecond { get; private set; }

    public string SpeedText
    {
        get => _speedText;
        set => SetProperty(ref _speedText, value);
    }

    public string RemainingText
    {
        get => _remainingText;
        set => SetProperty(ref _remainingText, value);
    }

    public string EtaText
    {
        get => _etaText;
        set => SetProperty(ref _etaText, value);
    }

    public void UpdateTelemetry(double bytesPerSecond)
    {
        BytesPerSecond = Math.Max(0, bytesPerSecond);
        double remainingBytes = Math.Max(0, FileSizeBytes * (1 - Progress / 100.0));

        SpeedText = FormatSize(BytesPerSecond) + "/s";
        RemainingText = FormatSize(remainingBytes);
        EtaText = BytesPerSecond <= 0
            ? ""
            : TimeSpan.FromSeconds(remainingBytes / BytesPerSecond).ToString(@"hh\:mm\:ss");
    }

    public static string FormatSize(double bytes)
    {
        string[] units = { "B", "KB", "MB", "GB", "TB" };
        double value = bytes;
        int unit = 0;
        while (value >= 1024 && unit < units.Length - 1)
        {
            value /= 1024;
            unit++;
        }

        return $"{value:0.##} {units[unit]}";
    }
}
