using System.Text.Json;
using GithubReleaseUploader.Models;

namespace GithubReleaseUploader.Services;

/// <summary>
/// Keeps finished uploads in LocalApplicationData/uploads.json so the queue
/// survives a restart. Separate from accounts.json and settings.json.
/// </summary>
public sealed class UploadHistoryService
{
    private const int MaxEntries = 200;

    private static readonly string DirectoryPath = Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
        "GithubReleaseUploader");

    private static readonly string FilePath = Path.Combine(DirectoryPath, "uploads.json");

    private static readonly JsonSerializerOptions JsonOptions = new() { WriteIndented = true };

    private readonly object _gate = new();
    private List<UploadHistoryEntry> _entries;

    public UploadHistoryService() => _entries = Load();

    public IReadOnlyList<UploadHistoryEntry> Entries
    {
        get
        {
            lock (_gate)
                return _entries.ToList();
        }
    }

    public void Record(UploadItem item)
    {
        lock (_gate)
        {
            _entries.Insert(0, new UploadHistoryEntry
            {
                FilePath = item.FilePath,
                FileName = item.FileName,
                TagName = item.TagName,
                ReleaseTitle = item.ReleaseTitle,
                Repository = item.Repository,
                FileSizeBytes = item.FileSizeBytes,
                Progress = item.Progress,
                Status = item.Status,
                ErrorMessage = item.ErrorMessage,
                FinishedAt = DateTimeOffset.UtcNow
            });

            if (_entries.Count > MaxEntries)
                _entries = _entries.Take(MaxEntries).ToList();

            Save();
        }
    }

    public void Remove(UploadItem item)
    {
        lock (_gate)
        {
            _entries.RemoveAll(entry => entry.FilePath == item.FilePath
                                     && entry.TagName == item.TagName
                                     && entry.ReleaseTitle == item.ReleaseTitle);
            Save();
        }
    }

    public void Clear()
    {
        lock (_gate)
        {
            _entries.Clear();
            Save();
        }
    }

    private static List<UploadHistoryEntry> Load()
    {
        try
        {
            if (File.Exists(FilePath))
                return JsonSerializer.Deserialize<List<UploadHistoryEntry>>(File.ReadAllText(FilePath))
                       ?? new List<UploadHistoryEntry>();
        }
        catch
        {
            // A damaged history file must never block startup.
        }

        return new List<UploadHistoryEntry>();
    }

    private void Save()
    {
        try
        {
            Directory.CreateDirectory(DirectoryPath);
            File.WriteAllText(FilePath, JsonSerializer.Serialize(_entries, JsonOptions));
        }
        catch
        {
            // Best effort only.
        }
    }
}
