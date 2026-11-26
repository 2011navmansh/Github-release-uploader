using System.Diagnostics;
using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using GithubReleaseUploader.Models;

namespace GithubReleaseUploader.Services;

/// <summary>
/// GitHub REST API: repositories, releases, asset uploads and global file search.
/// </summary>
public sealed class GitHubApiClient
{
    private const string UserAgent = "ReleaseUploader/1.0";
    private const string ApiVersion = "2022-11-28";

    private readonly HttpClient _api;
    private readonly HttpClient _uploads;

    public GitHubApiClient(string token)
    {
        _api = CreateClient("https://api.github.com/", token);
        _uploads = CreateClient("https://uploads.github.com/", token);
    }

    private static HttpClient CreateClient(string baseUrl, string token)
    {
        var client = new HttpClient { BaseAddress = new Uri(baseUrl) };
        client.DefaultRequestHeaders.UserAgent.ParseAdd(UserAgent);
        client.DefaultRequestHeaders.Accept.Add(new MediaTypeWithQualityHeaderValue("application/vnd.github+json"));
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);
        client.DefaultRequestHeaders.TryAddWithoutValidation("X-GitHub-Api-Version", ApiVersion);
        return client;
    }

    public async Task<IReadOnlyList<GitHubRepository>> ListRepositoriesAsync()
        => await _api.GetFromJsonAsync<List<GitHubRepository>>("user/repos?per_page=100&sort=updated")
           ?? new List<GitHubRepository>();

    public async Task<IReadOnlyList<GitHubRelease>> ListReleasesAsync(string repository)
        => await _api.GetFromJsonAsync<List<GitHubRelease>>($"repos/{repository}/releases?per_page=100")
           ?? new List<GitHubRelease>();

    public async Task<GitHubRelease> EnsureReleaseAsync(string repository, string tagName, string releaseTitle)
    {
        var existing = await _api.GetAsync($"repos/{repository}/releases/tags/{Uri.EscapeDataString(tagName)}");
        if (existing.IsSuccessStatusCode)
            return (await existing.Content.ReadFromJsonAsync<GitHubRelease>())!;

        var body = new
        {
            tag_name = tagName,
            name = string.IsNullOrWhiteSpace(releaseTitle) ? tagName : releaseTitle,
            draft = false,
            prerelease = false
        };

        var created = await _api.PostAsJsonAsync($"repos/{repository}/releases", body);
        created.EnsureSuccessStatusCode();
        return (await created.Content.ReadFromJsonAsync<GitHubRelease>())!;
    }

    public async Task<GitHubRelease> UpdateReleaseAsync(string repository, long releaseId, string newName)
    {
        var response = await _api.PatchAsJsonAsync(
            $"repos/{repository}/releases/{releaseId}",
            new { name = newName });
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<GitHubRelease>())!;
    }

    public async Task DeleteReleaseAsync(string repository, long releaseId)
    {
        var response = await _api.DeleteAsync($"repos/{repository}/releases/{releaseId}");
        response.EnsureSuccessStatusCode();
    }

    public async Task UploadAssetAsync(
        string repository,
        long releaseId,
        string filePath,
        IProgress<double> progress,
        CancellationToken cancellationToken,
        Func<long>? speedLimit = null)
    {
        string fileName = Path.GetFileName(filePath);
        string url = $"repos/{repository}/releases/{releaseId}/assets?name={Uri.EscapeDataString(fileName)}";

        await using var file = new FileStream(filePath, FileMode.Open, FileAccess.Read, FileShare.Read);
        using var content = new ProgressFileContent(file, progress, speedLimit);
        content.Headers.ContentType = new MediaTypeHeaderValue("application/octet-stream");

        using var response = await _uploads.PostAsync(url, content, cancellationToken);
        response.EnsureSuccessStatusCode();
    }

    public async Task<IReadOnlyList<FileSearchResult>> SearchFilesAsync(string query)
    {
        if (string.IsNullOrWhiteSpace(query))
            return Array.Empty<FileSearchResult>();

        var results = new List<FileSearchResult>();
        var repositories = await ListRepositoriesAsync();
        string needle = query.Trim();

        foreach (var repository in repositories)
        {
            var releases = await ListReleasesAsync(repository.FullName);
            foreach (var release in releases)
            {
                foreach (var asset in release.Assets)
                {
                    if (!asset.Name.Contains(needle, StringComparison.OrdinalIgnoreCase))
                        continue;

                    results.Add(new FileSearchResult(
                        repository.FullName,
                        release.TagName,
                        asset.Name,
                        UploadItem.FormatSize(asset.Size),
                        asset.BrowserDownloadUrl));
                }
            }
        }

        return results;
    }

    private sealed class ProgressFileContent : HttpContent
    {
        private readonly Stream _stream;
        private readonly IProgress<double> _progress;
        private readonly Func<long>? _speedLimit;

        public ProgressFileContent(Stream stream, IProgress<double> progress, Func<long>? speedLimit)
        {
            _stream = stream;
            _progress = progress;
            _speedLimit = speedLimit;
        }

        protected override async Task SerializeToStreamAsync(Stream stream, TransportContext? context)
        {
            var buffer = new byte[81920];
            long total = _stream.Length;
            long copied = 0;
            var stopwatch = Stopwatch.StartNew();

            int read;
            while ((read = await _stream.ReadAsync(buffer)) > 0)
            {
                long limit = _speedLimit?.Invoke() ?? 0;
                if (limit > 0)
                {
                    long expectedMs = (long)(copied * 1000.0 / limit);
                    int delay = (int)(expectedMs - stopwatch.ElapsedMilliseconds);
                    if (delay > 0)
                        await Task.Delay(delay);
                }

                await stream.WriteAsync(buffer.AsMemory(0, read));
                copied += read;
                _progress.Report(copied * 100.0 / Math.Max(1, total));
            }
        }

        protected override bool TryComputeLength(out long length)
        {
            length = _stream.Length;
            return true;
        }
    }
}
