using System.Text.Json;

namespace GithubReleaseUploader.Services;

/// <summary>
/// Settings in LocalApplicationData/settings.json. Property names are kept
/// identical so existing settings files load unchanged.
/// </summary>
public sealed class AppSettings
{
    private static readonly string DirectoryPath = Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
        "GithubReleaseUploader");

    private static readonly string FilePath = Path.Combine(DirectoryPath, "settings.json");

    public bool RunAtStartup { get; set; }
    public bool MinimizeToTray { get; set; }
    public bool CloseToTray { get; set; }
    public bool SpeedLimitEnabled { get; set; }
    public double SpeedLimitKBps { get; set; } = 1024;

    /// <summary>Bytes per second, or 0 when unlimited.</summary>
    public long EffectiveSpeedLimitBytesPerSecond =>
        SpeedLimitEnabled && SpeedLimitKBps > 0 ? (long)(SpeedLimitKBps * 1024) : 0;

    public static AppSettings Load()
    {
        try
        {
            if (File.Exists(FilePath))
                return JsonSerializer.Deserialize<AppSettings>(File.ReadAllText(FilePath)) ?? new AppSettings();
        }
        catch
        {
            // Damaged files fall back to defaults.
        }

        return new AppSettings();
    }

    public void Save()
    {
        try
        {
            Directory.CreateDirectory(DirectoryPath);
            File.WriteAllText(FilePath, JsonSerializer.Serialize(this, JsonOptions));
        }
        catch
        {
            // Saving is best effort.
        }
    }

    private static readonly JsonSerializerOptions JsonOptions = new() { WriteIndented = true };
}
