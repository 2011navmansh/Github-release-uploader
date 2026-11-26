using System.Diagnostics;
using GithubReleaseUploader.Models;

namespace GithubReleaseUploader.Services;

/// <summary>
/// Drives uploads to GitHub Releases and reports live telemetry. Without a token
/// the original local simulation keeps the interface usable.
/// </summary>
public sealed class UploadService
{
    private readonly GitHubApiClient? _api;

    public UploadService(string? token = null)
        => _api = string.IsNullOrWhiteSpace(token) ? null : new GitHubApiClient(token);

    public async Task RunAsync(UploadItem item, CancellationToken cancellationToken)
    {
        item.Status = UploadStatus.Uploading;
        item.ErrorMessage = "";

        try
        {
            if (_api is null)
            {
                await SimulateAsync(item, cancellationToken);
            }
            else
            {
                await UploadToGitHubAsync(item, cancellationToken);
            }

            item.Progress = 100;
            item.UpdateTelemetry(0);
            item.Status = UploadStatus.Completed;
        }
        catch (OperationCanceledException)
        {
            item.Status = item.PauseRequested ? UploadStatus.Paused : UploadStatus.Canceled;
            item.SpeedText = "0 B/s";
            item.EtaText = "";
        }
        catch (Exception ex)
        {
            item.ErrorMessage = ex.Message;
            item.Status = UploadStatus.Failed;
            item.SpeedText = "0 B/s";
            item.EtaText = "";
        }
    }

    private async Task UploadToGitHubAsync(UploadItem item, CancellationToken cancellationToken)
    {
        var release = await _api!.EnsureReleaseAsync(item.Repository, item.TagName, item.ReleaseTitle);

        var stopwatch = Stopwatch.StartNew();
        long lastBytes = 0;

        var progress = new Progress<double>(value =>
        {
            item.Progress = value;
            long bytes = (long)(item.FileSizeBytes * value / 100.0);
            double seconds = stopwatch.Elapsed.TotalSeconds;
            if (seconds <= 0.05)
                return;

            item.UpdateTelemetry((bytes - lastBytes) / seconds);
            lastBytes = bytes;
            stopwatch.Restart();
        });

        await _api.UploadAssetAsync(
            item.Repository,
            release.Id,
            item.FilePath,
            progress,
            cancellationToken,
            () => App.Settings.EffectiveSpeedLimitBytesPerSecond);
    }

    private static async Task SimulateAsync(UploadItem item, CancellationToken cancellationToken)
    {
        var random = new Random();
        var tick = TimeSpan.FromMilliseconds(250);

        while (item.Progress < 100)
        {
            await Task.Delay(tick, cancellationToken);

            double bytesPerSecond = (2 + random.NextDouble() * 18) * 1024 * 1024;
            long limit = App.Settings.EffectiveSpeedLimitBytesPerSecond;
            if (limit > 0)
                bytesPerSecond = Math.Min(bytesPerSecond, limit);

            item.Progress = Math.Min(
                100,
                item.Progress + bytesPerSecond * tick.TotalSeconds / Math.Max(1, item.FileSizeBytes) * 100);
            item.UpdateTelemetry(bytesPerSecond);
        }
    }
}
