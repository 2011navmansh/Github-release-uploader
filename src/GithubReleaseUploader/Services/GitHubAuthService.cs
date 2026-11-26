using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Net.Sockets;
using System.Text;
using GithubReleaseUploader.Models;
using Windows.System;

namespace GithubReleaseUploader.Services;

/// <summary>
/// GitHub sign-in: personal access token, browser OAuth over loopback, and the
/// OAuth device-code flow.
/// </summary>
public sealed class GitHubAuthService
{
    private static readonly HttpClient ApiClient = CreateJsonClient();
    private static readonly HttpClient FormClient = CreateFormClient();

    public static string? LastAuthorizationUrl { get; private set; }

    private static HttpClient CreateJsonClient()
    {
        var client = new HttpClient { BaseAddress = new Uri("https://api.github.com/") };
        client.DefaultRequestHeaders.UserAgent.ParseAdd("ReleaseUploader/1.0");
        client.DefaultRequestHeaders.Accept.Add(new MediaTypeWithQualityHeaderValue("application/vnd.github+json"));
        client.DefaultRequestHeaders.TryAddWithoutValidation("X-GitHub-Api-Version", "2022-11-28");
        return client;
    }

    private static HttpClient CreateFormClient()
    {
        var client = new HttpClient();
        client.DefaultRequestHeaders.Accept.Add(new MediaTypeWithQualityHeaderValue("application/json"));
        client.DefaultRequestHeaders.UserAgent.ParseAdd("ReleaseUploader/1.0");
        return client;
    }

    public async Task<AuthSession> LoginWithTokenAsync(string token, CancellationToken cancellationToken = default)
    {
        string trimmed = token.Trim();
        if (string.IsNullOrWhiteSpace(trimmed))
            throw new InvalidOperationException("Enter a personal access token.");

        using var request = new HttpRequestMessage(HttpMethod.Get, "user");
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", trimmed);

        var response = await ApiClient.SendAsync(request, cancellationToken);
        response.EnsureSuccessStatusCode();

        var user = await response.Content.ReadFromJsonAsync<GitHubUser>();
        return new AuthSession("Personal access token", trimmed, user?.Login ?? "");
    }

    public async Task<AuthSession> LoginWithBrowserAsync(
        Action<string>? onAuthorizationUrl = null,
        CancellationToken cancellationToken = default)
    {
        cancellationToken.ThrowIfCancellationRequested();
        EnsureClientId();

        var listener = new TcpListener(IPAddress.Loopback, 0);
        listener.Start();

        try
        {
            int port = ((IPEndPoint)listener.LocalEndpoint).Port;
            string redirectUri = $"{GitHubConfig.RedirectUriBase}:{port}/callback";
            string state = Guid.NewGuid().ToString("N");

            string authorizeUrl = "https://github.com/login/oauth/authorize"
                                  + $"?client_id={Uri.EscapeDataString(GitHubConfig.ClientId)}"
                                  + $"&redirect_uri={Uri.EscapeDataString(redirectUri)}"
                                  + $"&scope={Uri.EscapeDataString(GitHubConfig.Scopes)}"
                                  + $"&state={state}";

            LastAuthorizationUrl = authorizeUrl;
            onAuthorizationUrl?.Invoke(authorizeUrl);

            try
            {
                await Launcher.LaunchUriAsync(new Uri(authorizeUrl));
            }
            catch (Exception ex)
            {
                throw new InvalidOperationException(
                    "Could not open the browser. Use the link shown in the app and paste it into the address bar. " + ex.Message);
            }

            string code = await WaitForCallbackCodeAsync(listener, state, cancellationToken);
            string token = await ExchangeCodeForTokenAsync(code, redirectUri, cancellationToken);

            return new AuthSession("GitHub (browser)", token, await GetLoginAsync(token, cancellationToken));
        }
        finally
        {
            listener.Stop();
            LastAuthorizationUrl = null;
        }
    }

    public async Task<AuthSession> LoginWithDeviceAsync(
        Action<DeviceCodeResponse> onCodeReceived,
        CancellationToken cancellationToken = default)
    {
        cancellationToken.ThrowIfCancellationRequested();
        EnsureClientId();

        var startValues = new Dictionary<string, string>
        {
            ["client_id"] = GitHubConfig.ClientId,
            ["scope"] = GitHubConfig.Scopes
        };

        var response = await PostFormAsync("https://github.com/login/device/code", startValues, cancellationToken);
        var device = await response.Content.ReadFromJsonAsync<DeviceCodeResponse>(cancellationToken: cancellationToken)
                     ?? throw new InvalidOperationException("Could not start device login.");

        if (!string.IsNullOrEmpty(device.Error))
            throw new InvalidOperationException(device.ErrorDescription ?? device.Error);

        onCodeReceived(device);

        try
        {
            await Launcher.LaunchUriAsync(new Uri(device.VerificationUri));
        }
        catch (Exception ex)
        {
            throw new InvalidOperationException(
                "Could not open the browser. Open " + device.VerificationUri + " yourself. " + ex.Message);
        }

        var deadline = DateTime.UtcNow.AddSeconds(device.ExpiresIn);
        while (DateTime.UtcNow < deadline)
        {
            cancellationToken.ThrowIfCancellationRequested();
            await Task.Delay(TimeSpan.FromSeconds(Math.Max(5, device.Interval)), cancellationToken);

            var pollValues = new Dictionary<string, string>
            {
                ["client_id"] = GitHubConfig.ClientId,
                ["device_code"] = device.DeviceCode,
                ["grant_type"] = "urn:ietf:params:oauth:grant-type:device_code"
            };

            var tokenResponse = await PostFormAsync("https://github.com/login/oauth/access_token", pollValues, cancellationToken);
            var result = await tokenResponse.Content.ReadFromJsonAsync<TokenResponse>(cancellationToken: cancellationToken);

            if (!string.IsNullOrEmpty(result?.AccessToken))
                return new AuthSession("GitHub (code)", result.AccessToken, await GetLoginAsync(result.AccessToken, cancellationToken));

            if (result?.Error == "expired_token")
                throw new InvalidOperationException("The device code expired. Try again.");

            if (result?.Error == "access_denied")
                throw new InvalidOperationException("Authorization was denied. Return to the app and try again.");
        }

        cancellationToken.ThrowIfCancellationRequested();
        throw new InvalidOperationException("Device login timed out. Try again.");
    }

    public static async Task<string> GetLoginAsync(string token, CancellationToken cancellationToken = default)
    {
        using var request = new HttpRequestMessage(HttpMethod.Get, "user");
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);

        var response = await ApiClient.SendAsync(request, cancellationToken);
        response.EnsureSuccessStatusCode();

        var user = await response.Content.ReadFromJsonAsync<GitHubUser>();
        return user?.Login ?? "";
    }

    private static async Task<string> WaitForCallbackCodeAsync(
        TcpListener listener,
        string expectedState,
        CancellationToken cancellationToken)
    {
        var acceptTask = listener.AcceptTcpClientAsync();
        var timeout = Task.Delay(TimeSpan.FromMinutes(3));
        var cancelSignal = new TaskCompletionSource<bool>(TaskCreationOptions.RunContinuationsAsynchronously);
        using var registration = cancellationToken.Register(() => cancelSignal.TrySetResult(true));

        var completed = await Task.WhenAny(acceptTask, timeout, cancelSignal.Task);
        cancellationToken.ThrowIfCancellationRequested();

        if (completed == cancelSignal.Task)
            throw new OperationCanceledException(cancellationToken);

        if (completed == timeout)
            throw new InvalidOperationException(
                "Timed out waiting for GitHub. Check that the OAuth callback is http://127.0.0.1 and try again.");

        using var client = await acceptTask;
        using var stream = client.GetStream();
        string requestText = await ReadRequestAsync(stream);
        string[] lines = requestText.Split("\r\n", StringSplitOptions.RemoveEmptyEntries);

        string? target = null;
        if (lines.Length > 0 && lines[0].StartsWith("GET ", StringComparison.Ordinal))
        {
            string[] parts = lines[0].Split(' ');
            if (parts.Length > 1
                && Uri.TryCreate(GitHubConfig.RedirectUriBase + parts[1], UriKind.Absolute, out var callback))
                target = callback.PathAndQuery;
        }

        var query = target is null
            ? new Dictionary<string, string>()
            : ParseQuery(new Uri(GitHubConfig.RedirectUriBase + target).Query);

        bool denied = query.TryGetValue("error", out var error);
        bool valid = !denied
                     && query.GetValueOrDefault("state") == expectedState
                     && !string.IsNullOrEmpty(query.GetValueOrDefault("code"));

        await WritePageAsync(stream, valid ? "Signed in." : "Sign-in was not completed.");

        if (denied)
            throw new InvalidOperationException(
                "GitHub did not complete the login: " + (query.GetValueOrDefault("error_description") ?? error));

        if (query.GetValueOrDefault("state") != expectedState)
            throw new InvalidOperationException("OAuth state mismatch. Try signing in again.");

        return query.GetValueOrDefault("code")
               ?? throw new InvalidOperationException("No authorization code received.");
    }

    private static async Task<string> ReadRequestAsync(Stream stream)
    {
        var buffer = new byte[8192];
        using var content = new MemoryStream();
        while (content.Length < 16384)
        {
            int read = await stream.ReadAsync(buffer);
            if (read == 0)
                break;

            content.Write(buffer, 0, read);
            string text = Encoding.UTF8.GetString(content.ToArray());
            if (text.Contains("\r\n\r\n", StringComparison.Ordinal) || text.Contains("\n\n", StringComparison.Ordinal))
                break;
        }

        return Encoding.UTF8.GetString(content.ToArray());
    }

    private static async Task WritePageAsync(Stream stream, string message)
    {
        string html = "<html><body><h2>" + WebUtility.HtmlEncode(message)
                      + "</h2><p>You can close this window and return to the app.</p></body></html>";
        byte[] bytes = Encoding.UTF8.GetBytes(
            "HTTP/1.1 200 OK\r\nContent-Type: text/html; charset=utf-8\r\nContent-Length: "
            + Encoding.UTF8.GetByteCount(html) + "\r\nConnection: close\r\n\r\n" + html);
        await stream.WriteAsync(bytes);
    }

    private static async Task<string> ExchangeCodeForTokenAsync(
        string code,
        string redirectUri,
        CancellationToken cancellationToken)
    {
        var values = new Dictionary<string, string>
        {
            ["client_id"] = GitHubConfig.ClientId,
            ["code"] = code,
            ["redirect_uri"] = redirectUri
        };

        var response = await PostFormAsync("https://github.com/login/oauth/access_token", values, cancellationToken);
        var result = await response.Content.ReadFromJsonAsync<TokenResponse>(cancellationToken: cancellationToken)
                     ?? throw new InvalidOperationException("Token exchange failed.");

        if (!string.IsNullOrEmpty(result.Error))
            throw new InvalidOperationException(result.ErrorDescription ?? result.Error);

        return result.AccessToken ?? throw new InvalidOperationException("No access token returned.");
    }

    private static async Task<HttpResponseMessage> PostFormAsync(
        string url,
        Dictionary<string, string> values,
        CancellationToken cancellationToken = default)
    {
        using var request = new HttpRequestMessage(HttpMethod.Post, url)
        {
            Content = new FormUrlEncodedContent(values)
        };
        return await FormClient.SendAsync(request, cancellationToken);
    }

    private static Dictionary<string, string> ParseQuery(string query)
    {
        var result = new Dictionary<string, string>();
        foreach (string part in query.TrimStart('?').Split('&', StringSplitOptions.RemoveEmptyEntries))
        {
            string[] pair = part.Split('=', 2);
            result[Uri.UnescapeDataString(pair[0])] = pair.Length > 1 ? Uri.UnescapeDataString(pair[1]) : "";
        }

        return result;
    }

    private static void EnsureClientId()
    {
        if (string.IsNullOrWhiteSpace(GitHubConfig.ClientId) || GitHubConfig.ClientId.StartsWith("YOUR_"))
            throw new InvalidOperationException(
                "Browser and code login need an OAuth client ID. Put it in oauth.json next to the app, or sign in with a personal access token.");
    }
}
