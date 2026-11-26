using System.Collections.ObjectModel;
using System.ComponentModel;
using GithubReleaseUploader.Models;
using GithubReleaseUploader.Services;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Media.Animation;
using Windows.ApplicationModel.DataTransfer;
using Windows.Storage;
using Windows.Storage.Pickers;

namespace GithubReleaseUploader.Views;

/// <summary>
/// Main app shell: navigation, drag-and-drop upload setup, live upload queue,
/// dashboard figures, bulk controls and persisted history.
/// </summary>
public sealed partial class ShellView : UserControl
{
    public event EventHandler? LoggedOut;
    public event EventHandler<AuthSession>? LoggedOutAfterSwitch;

    private enum UploadFilter { All, Active, Finished }

    private readonly AuthSession _session;
    private readonly AccountStore _accounts = new();
    private readonly UploadHistoryService _history = new();
    private readonly GitHubApiClient _api;
    private readonly UploadService _uploadService;

    private readonly ObservableCollection<UploadItem> _uploads = new();
    private readonly Dictionary<UploadItem, CancellationTokenSource> _cancellations = new();
    private readonly List<UploadItem> _pending = new();
    private UploadItem? _activeUpload;
    private readonly ObservableCollection<GitHubRelease> _releaseItems = new();
    private readonly ObservableCollection<FileSearchResult> _searchResults = new();

    private List<GitHubRelease> _releases = new();
    private long _editingReleaseId;
    private bool _settingsLoaded;
    private bool _windowDragActive;
    private UploadFilter _uploadFilter = UploadFilter.All;

    public ShellView(AuthSession session)
    {
        InitializeComponent();

        _session = session;
        _api = new GitHubApiClient(session.Token);
        _uploadService = new UploadService(session.Token);

        UploadsList.ItemsSource = _uploads;
        ReleasesList.ItemsSource = _releaseItems;
        SearchResultsList.ItemsSource = _searchResults;

        foreach (var entry in _history.Entries)
            RestoreUpload(entry);

        AccountText.Text = "Signed in with " + session.Method;
        TokenText.Text = "Token saved for this session: "
                         + (session.Token.Length > 8
                             ? session.Token[..4] + "••••" + session.Token[^4..]
                             : "••••");

        UiAnimationHelper.AddHoverEffect(
            BrowseButton, SearchButton, ReleaseActionButton,
            NavAllButton, NavActiveButton, NavFinishedButton,
            NavSearchButton, NavReleasesButton, NavSettingsButton,
            PauseAllButton, ResumeAllButton, RetryAllButton, ClearFinishedButton, ClearAllButton);

        RunAtStartupToggle.IsOn = App.Settings.RunAtStartup;
        SpeedLimitToggle.IsOn = App.Settings.SpeedLimitEnabled;
        SpeedLimitBox.Text = App.Settings.SpeedLimitKBps.ToString();
        DarkThemeToggle.IsOn = App.IsDarkTheme;
        _settingsLoaded = true;

        SavedAccountsList.ItemsSource = _accounts.Accounts;
        UpdateStats();
    }

    private string SelectedRepository =>
        (RepositoryComboBox.SelectedItem as GitHubRepository)?.FullName ?? "owner/repo";

    // ---------- Startup and navigation ----------

    private async void UserControl_Loaded(object sender, RoutedEventArgs e)
    {
        try
        {
            var repositories = await _api.ListRepositoriesAsync();
            RepositoryComboBox.ItemsSource = repositories;
            if (repositories.Count > 0)
                RepositoryComboBox.SelectedIndex = 0;
            else
                RepositoryComboBox.PlaceholderText = "No repositories found";
        }
        catch (Exception ex)
        {
            RepositoryComboBox.PlaceholderText = "Could not load repositories: " + ex.Message;
        }
    }

    private void SelectNav(Button active)
    {
        foreach (var button in new[]
                 {
                     NavAllButton, NavActiveButton, NavFinishedButton,
                     NavSearchButton, NavReleasesButton, NavSettingsButton
                 })
        {
            bool selected = button == active;
            button.Background = selected
                ? (Microsoft.UI.Xaml.Media.Brush)Application.Current.Resources["AppAccentBrush"]
                : null;
            button.Foreground = (Microsoft.UI.Xaml.Media.Brush)Application.Current.Resources[
                selected ? "AppTextPrimaryBrush" : "AppTextSecondaryBrush"];
        }
    }

    private void ApplyUploadFilter()
    {
        UploadsList.ItemsSource = _uploadFilter switch
        {
            UploadFilter.Active => _uploads.Where(item => item.Status is UploadStatus.Queued
                                                      or UploadStatus.Uploading
                                                      or UploadStatus.Paused).ToList(),
            UploadFilter.Finished => _uploads.Where(item => item.Status is UploadStatus.Completed
                                                        or UploadStatus.Failed
                                                        or UploadStatus.Canceled).ToList(),
            _ => _uploads
        };
    }

    private void ShowSection(UIElement section)
    {
        UploadsPanel.Visibility = section == UploadsPanel ? Visibility.Visible : Visibility.Collapsed;
        SearchPanel.Visibility = section == SearchPanel ? Visibility.Visible : Visibility.Collapsed;
        ReleasesPanel.Visibility = section == ReleasesPanel ? Visibility.Visible : Visibility.Collapsed;
        SettingsPanel.Visibility = section == SettingsPanel ? Visibility.Visible : Visibility.Collapsed;
    }

    private void NavAll_Click(object sender, RoutedEventArgs e)
    {
        _uploadFilter = UploadFilter.All;
        ApplyUploadFilter();
        SelectNav(NavAllButton);
        ShowSection(UploadsPanel);
    }

    private void NavActive_Click(object sender, RoutedEventArgs e)
    {
        _uploadFilter = UploadFilter.Active;
        ApplyUploadFilter();
        SelectNav(NavActiveButton);
        ShowSection(UploadsPanel);
    }

    private void NavFinished_Click(object sender, RoutedEventArgs e)
    {
        _uploadFilter = UploadFilter.Finished;
        ApplyUploadFilter();
        SelectNav(NavFinishedButton);
        ShowSection(UploadsPanel);
    }

    private void NavSearch_Click(object sender, RoutedEventArgs e)
    {
        SelectNav(NavSearchButton);
        ShowSection(SearchPanel);
    }

    private void NavReleases_Click(object sender, RoutedEventArgs e)
    {
        SelectNav(NavReleasesButton);
        ShowSection(ReleasesPanel);
    }

    private void NavSettings_Click(object sender, RoutedEventArgs e)
    {
        SelectNav(NavSettingsButton);
        ShowSection(SettingsPanel);
    }

    // ---------- Dashboard figures (derived from real in-memory uploads) ----------

    private void AttachUpload(UploadItem item)
        => item.PropertyChanged += Upload_PropertyChanged;

    private void DetachUpload(UploadItem item)
        => item.PropertyChanged -= Upload_PropertyChanged;

    private void Upload_PropertyChanged(object? sender, PropertyChangedEventArgs e)
    {
        if (e.PropertyName is nameof(UploadItem.Status)
            or nameof(UploadItem.Progress)
            or nameof(UploadItem.BytesPerSecond))
        {
            DispatcherQueue.TryEnqueue(UpdateStats);
        }
    }

    private void UpdateStats()
    {
        int active = _uploads.Count(item => item.Status is UploadStatus.Queued
                                        or UploadStatus.Uploading
                                        or UploadStatus.Paused);
        int completed = _uploads.Count(item => item.Status == UploadStatus.Completed);
        int failed = _uploads.Count(item => item.Status == UploadStatus.Failed);
        long uploadedBytes = _uploads.Where(item => item.Status == UploadStatus.Completed)
                                     .Sum(item => item.FileSizeBytes);
        double speed = _uploads.Where(item => item.Status == UploadStatus.Uploading)
                               .Sum(item => item.BytesPerSecond);

        StatsActiveText.Text = active.ToString();
        StatsCompletedText.Text = completed.ToString();
        StatsFailedText.Text = failed.ToString();
        StatsUploadedText.Text = UploadItem.FormatSize(uploadedBytes);
        StatsSpeedText.Text = speed > 0 ? UploadItem.FormatSize(speed) + "/s" : "idle";

        int visibleUploads = UploadsList.ItemsSource is IEnumerable<UploadItem> items
            ? items.Count()
            : _uploads.Count;
        UploadsEmptyText.Visibility = visibleUploads == 0 ? Visibility.Visible : Visibility.Collapsed;
        ReleasesEmptyText.Visibility = _releaseItems.Count == 0 ? Visibility.Visible : Visibility.Collapsed;
    }

    // ---------- Repository and releases ----------

    private async void RepositoryComboBox_SelectionChanged(object sender, SelectionChangedEventArgs e)
    {
        if (RepositoryComboBox.SelectedItem is not GitHubRepository repository)
            return;

        try
        {
            _releases = (await _api.ListReleasesAsync(repository.FullName)).ToList();
            _releaseItems.Clear();
            foreach (var release in _releases)
                _releaseItems.Add(release);
        }
        catch
        {
            _releases = new List<GitHubRelease>();
            _releaseItems.Clear();
        }

        UpdateStats();
    }

    // ---------- Drag and drop (drop zone and whole window) ----------

    private void AnimateDropZone(bool active)
    {
        Animate(DropGlow, "Opacity", active ? 0.16 : 0.0, 180);
        Animate(DropScale, "ScaleX", active ? 1.015 : 1.0, 220);
        Animate(DropScale, "ScaleY", active ? 1.015 : 1.0, 220);
    }

    private static void Animate(DependencyObject target, string property, double to, int milliseconds)
    {
        var animation = new DoubleAnimation
        {
            To = to,
            Duration = new Duration(TimeSpan.FromMilliseconds(milliseconds))
        };

        var storyboard = new Storyboard();
        storyboard.Children.Add(animation);
        Storyboard.SetTarget(animation, target);
        Storyboard.SetTargetProperty(animation, property);
        storyboard.Begin();
    }

    private void DropZone_DragEnter(object sender, DragEventArgs e)
    {
        if (!e.DataView.Contains(StandardDataFormats.StorageItems))
            return;

        e.AcceptedOperation = DataPackageOperation.Copy;
        DropHint.Text = "Release to add files";
        AnimateDropZone(true);
    }

    private void DropZone_DragOver(object sender, DragEventArgs e)
    {
        if (e.DataView.Contains(StandardDataFormats.StorageItems))
            e.AcceptedOperation = DataPackageOperation.Copy;
    }

    private void DropZone_DragLeave(object sender, DragEventArgs e)
    {
        DropHint.Text = "Drop files here to upload";
        AnimateDropZone(false);
    }

    private async void DropZone_Drop(object sender, DragEventArgs e)
    {
        AnimateDropZone(false);
        DropHint.Text = "Drop files here to upload";

        if (!e.DataView.Contains(StandardDataFormats.StorageItems))
            return;

        e.Handled = true;
        await HandleDroppedFilesAsync(await e.DataView.GetStorageItemsAsync());
    }

    private void Window_DragEnter(object sender, DragEventArgs e)
    {
        if (_windowDragActive || !e.DataView.Contains(StandardDataFormats.StorageItems))
            return;

        _windowDragActive = true;
        e.AcceptedOperation = DataPackageOperation.Copy;
        WindowDropOverlay.Visibility = Visibility.Visible;
    }

    private void Window_DragOver(object sender, DragEventArgs e)
    {
        if (e.DataView.Contains(StandardDataFormats.StorageItems))
            e.AcceptedOperation = DataPackageOperation.Copy;
    }

    private void Window_DragLeave(object sender, DragEventArgs e)
    {
        if (!_windowDragActive)
            return;

        _windowDragActive = false;
        WindowDropOverlay.Visibility = Visibility.Collapsed;
    }

    private async void Window_Drop(object sender, DragEventArgs e)
    {
        _windowDragActive = false;
        WindowDropOverlay.Visibility = Visibility.Collapsed;

        if (e.Handled || !e.DataView.Contains(StandardDataFormats.StorageItems))
            return;

        e.Handled = true;
        await HandleDroppedFilesAsync(await e.DataView.GetStorageItemsAsync());
    }

    private async Task HandleDroppedFilesAsync(IReadOnlyList<IStorageItem> items)
    {
        var files = items.OfType<IStorageFile>()
                         .Select(file => new DroppedFile(
                             file.Path,
                             file.Name,
                             UploadItem.FormatSize(new FileInfo(file.Path).Length)))
                         .ToList();

        await ShowSetupAndStartAsync(files);
    }

    private async void Browse_Click(object sender, RoutedEventArgs e)
    {
        var picker = new FileOpenPicker();
        picker.FileTypeFilter.Add("*");

        var hwnd = WinRT.Interop.WindowNative.GetWindowHandle(App.CurrentWindow!);
        WinRT.Interop.InitializeWithWindow.Initialize(picker, hwnd);

        var picked = await picker.PickMultipleFilesAsync();
        if (picked.Count == 0)
            return;

        var files = picked
            .Select(file => new DroppedFile(
                file.Path,
                file.Name,
                UploadItem.FormatSize(new FileInfo(file.Path).Length)))
            .ToList();

        await ShowSetupAndStartAsync(files);
    }

    private async Task ShowSetupAndStartAsync(List<DroppedFile> files)
    {
        if (files.Count == 0)
            return;

        var completion = new TaskCompletionSource<(string Tag, string Title)?>();

        void OnStarted(object? sender, (string Tag, string Title) result)
            => completion.TrySetResult(result);

        void OnCancelled(object? sender, EventArgs args)
            => completion.TrySetResult(null);

        SetupPanel.Started += OnStarted;
        SetupPanel.Cancelled += OnCancelled;
        SetupPanel.Configure(files, _releases.Select(release => release.TagName));
        SetupOverlay.Visibility = Visibility.Visible;

        var setup = await completion.Task;

        SetupOverlay.Visibility = Visibility.Collapsed;
        SetupPanel.Started -= OnStarted;
        SetupPanel.Cancelled -= OnCancelled;

        if (setup is null)
            return;

        string repository = SelectedRepository;
        foreach (var file in files)
        {
            var item = new UploadItem(file.FilePath, setup.Value.Tag, setup.Value.Title, repository);
            AttachUpload(item);
            _uploads.Add(item);
            EnqueueUpload(item);
        }

        if (_uploadFilter != UploadFilter.All)
            ApplyUploadFilter();

        UpdateStats();
    }

    // ---------- Upload lifecycle ----------

    private void RestoreUpload(UploadHistoryEntry entry)
    {
        var item = UploadItem.FromHistory(entry);
        AttachUpload(item);
        _uploads.Add(item);
    }

    // One upload at a time. Everything else waits in order, then starts
    // automatically when the active task settles.
    private void EnqueueUpload(UploadItem item)
    {
        if (!_pending.Contains(item))
            _pending.Add(item);

        ProcessQueue();
    }

    private void ProcessQueue()
    {
        if (_activeUpload is not null || _pending.Count == 0)
            return;

        var next = _pending[0];
        _pending.RemoveAt(0);

        if (next.Status is UploadStatus.Completed or UploadStatus.Canceled)
        {
            ProcessQueue();
            return;
        }

        _activeUpload = next;
        StartUploadCore(next);
    }

    private void StartUploadCore(UploadItem item)
    {
        if (_cancellations.TryGetValue(item, out var previous))
        {
            previous.Cancel();
            previous.Dispose();
        }

        var cancellation = new CancellationTokenSource();
        _cancellations[item] = cancellation;
        _ = RunAndNotifyAsync(item, cancellation);
    }

    private async Task RunAndNotifyAsync(UploadItem item, CancellationTokenSource cancellation)
    {
        await _uploadService.RunAsync(item, cancellation.Token);

        if (item.Status == UploadStatus.Completed)
            ShowToast("Upload complete", item.FileName + " was uploaded to " + item.TagName, item.DirectLink);
        else if (item.Status == UploadStatus.Failed)
            ShowToast("Upload failed", item.FileName + ": " + item.ErrorMessage);

        if (item.Status is UploadStatus.Completed or UploadStatus.Failed)
            _history.Record(item);

        if (_uploadFilter != UploadFilter.All)
            ApplyUploadFilter();

        UpdateStats();

        if (_activeUpload == item)
            _activeUpload = null;

        ProcessQueue();
    }

    private void ShowToast(string title, string message, string? link = null)
    {
        var toast = new ToastNotification(title, message, link);
        toast.Dismissed += (_, _) => ToastStack.Children.Remove(toast);
        ToastStack.Children.Add(toast);

        _ = Task.Delay(6000).ContinueWith(_ =>
            DispatcherQueue.TryEnqueue(() => ToastStack.Children.Remove(toast)));
    }

    // ---------- Single and bulk upload controls ----------

    private void PauseUpload_Click(object sender, RoutedEventArgs e)
    {
        if (((Button)sender).DataContext is not UploadItem item)
            return;

        item.PauseRequested = true;
        _pending.Remove(item);
        item.Status = UploadStatus.Paused;

        if (item == _activeUpload && _cancellations.TryGetValue(item, out var cancellation))
            cancellation.Cancel();
    }

    private void ResumeUpload_Click(object sender, RoutedEventArgs e)
    {
        if (((Button)sender).DataContext is not UploadItem item)
            return;

        ResetForRestart(item);
        EnqueueUpload(item);
    }

    private void RetryUpload_Click(object sender, RoutedEventArgs e)
    {
        if (((Button)sender).DataContext is not UploadItem item)
            return;

        ResetForRestart(item);
        EnqueueUpload(item);
    }

    private static void ResetForRestart(UploadItem item)
    {
        item.PauseRequested = false;
        item.ErrorMessage = "";
        item.Progress = 0;
    }

    private void CancelUpload_Click(object sender, RoutedEventArgs e)
    {
        if (((Button)sender).DataContext is not UploadItem item)
            return;

        item.PauseRequested = false;
        _pending.Remove(item);

        if (item == _activeUpload && _cancellations.TryGetValue(item, out var cancellation))
            cancellation.Cancel();
    }

    private void RemoveUpload_Click(object sender, RoutedEventArgs e)
    {
        if (((Button)sender).DataContext is not UploadItem item)
            return;

        bool wasActive = item == _activeUpload;
        CancelAndForget(item);
        _pending.Remove(item);
        if (wasActive)
            _activeUpload = null;

        _uploads.Remove(item);
        _history.Remove(item);

        if (_uploadFilter != UploadFilter.All)
            ApplyUploadFilter();

        UpdateStats();
        ProcessQueue();
    }

    private void CancelAndForget(UploadItem item)
    {
        if (!_cancellations.TryGetValue(item, out var cancellation))
            return;

        cancellation.Cancel();
        cancellation.Dispose();
        _cancellations.Remove(item);
    }

    private void PauseAll_Click(object sender, RoutedEventArgs e)
    {
        foreach (var item in _pending)
        {
            item.PauseRequested = true;
            item.Status = UploadStatus.Paused;
        }

        _pending.Clear();

        if (_activeUpload is not null)
        {
            _activeUpload.PauseRequested = true;
            if (_cancellations.TryGetValue(_activeUpload, out var cancellation))
                cancellation.Cancel();
        }
    }

    private void ResumeAll_Click(object sender, RoutedEventArgs e)
    {
        foreach (var item in _uploads.Where(item => item.CanResume).ToList())
        {
            ResetForRestart(item);
            EnqueueUpload(item);
        }
    }

    private void RetryAll_Click(object sender, RoutedEventArgs e)
    {
        foreach (var item in _uploads.Where(item => item.CanRetry).ToList())
        {
            ResetForRestart(item);
            EnqueueUpload(item);
        }
    }

    private void ClearFinishedButton_Click(object sender, RoutedEventArgs e)
    {
        var finished = _uploads
            .Where(item => item.Status is UploadStatus.Completed or UploadStatus.Failed or UploadStatus.Canceled)
            .ToList();

        foreach (var item in finished)
        {
            _pending.Remove(item);
            CancelAndForget(item);
            _uploads.Remove(item);
            _history.Remove(item);
        }

        if (_uploadFilter != UploadFilter.All)
            ApplyUploadFilter();

        UpdateStats();
        ShowToast("Finished uploads cleared", finished.Count + " item(s) removed from the queue and history.");
    }

    private void ClearAllButton_Click(object sender, RoutedEventArgs e)
    {
        foreach (var item in _uploads.ToList())
        {
            CancelAndForget(item);
            DetachUpload(item);
        }

        _pending.Clear();
        _activeUpload = null;
        _uploads.Clear();
        _history.Clear();
        ApplyUploadFilter();
        UpdateStats();
        ShowToast("Upload list cleared", "All uploads and saved history were removed.");
    }

    // ---------- Search ----------

    private async void Search_Click(object sender, RoutedEventArgs e)
    {
        string query = SearchBox.Text.Trim();
        if (string.IsNullOrWhiteSpace(query))
        {
            SearchStatus.Text = "Enter a file name to search.";
            return;
        }

        SearchStatus.Text = "Searching all repositories and releases for " + query + "...";
        _searchResults.Clear();

        try
        {
            var results = await _api.SearchFilesAsync(query);
            foreach (var result in results)
                _searchResults.Add(result);

            SearchStatus.Text = results.Count == 0
                ? "No files found. Try a different name."
                : results.Count + " file(s) found. Select one and copy its link.";
        }
        catch (Exception ex)
        {
            SearchStatus.Text = "Search failed: " + ex.Message;
        }
    }

    private void ClearSearch_Click(object sender, RoutedEventArgs e)
    {
        _searchResults.Clear();
        SearchStatus.Text = "Search results cleared. Run a search to see files again.";
    }

    private void CopySearchLink_Click(object sender, RoutedEventArgs e)
    {
        if (((Button)sender).DataContext is FileSearchResult result)
            CopyToClipboard(result.DownloadUrl);
    }

    private void CopySearchTagLink_Click(object sender, RoutedEventArgs e)
    {
        if (((Button)sender).DataContext is FileSearchResult result)
            CopyToClipboard(result.TagLink);
    }

    // ---------- Release manager ----------

    private async void RefreshReleases_Click(object sender, RoutedEventArgs e)
    {
        if (RepositoryComboBox.SelectedItem is not GitHubRepository repository)
            return;

        try
        {
            await RefreshReleasesAsync(repository.FullName);
        }
        catch (Exception ex)
        {
            ShowToast("Could not load releases", ex.Message);
        }
    }

    private async Task RefreshReleasesAsync(string repository)
    {
        _releases = (await _api.ListReleasesAsync(repository)).ToList();
        _releaseItems.Clear();
        foreach (var release in _releases)
            _releaseItems.Add(release);

        UpdateStats();
    }

    private async void ReleaseAction_Click(object sender, RoutedEventArgs e)
    {
        if (RepositoryComboBox.SelectedItem is not GitHubRepository repository)
            return;

        string tag = ReleaseTagBox.Text.Trim();
        string name = ReleaseNameBox.Text.Trim();
        if (string.IsNullOrWhiteSpace(tag))
            return;

        try
        {
            if (_editingReleaseId > 0)
            {
                await _api.UpdateReleaseAsync(repository.FullName, _editingReleaseId, name);
                ShowToast("Release updated", tag);
            }
            else
            {
                await _api.EnsureReleaseAsync(repository.FullName, tag, name);
                ShowToast("Release ready", tag);
            }

            ReleaseTagBox.Text = "";
            ReleaseNameBox.Text = "";
            ReleaseActionButton.Content = "Create release";
            _editingReleaseId = 0;
            await RefreshReleasesAsync(repository.FullName);
        }
        catch (Exception ex)
        {
            ShowToast("Release action failed", ex.Message);
        }
    }

    private void EditRelease_Click(object sender, RoutedEventArgs e)
    {
        if (((Button)sender).DataContext is not GitHubRelease release)
            return;

        _editingReleaseId = release.Id;
        ReleaseTagBox.Text = release.TagName;
        ReleaseNameBox.Text = release.Name;
        ReleaseActionButton.Content = "Save changes";
    }

    private void CancelReleaseEdit_Click(object sender, RoutedEventArgs e)
    {
        _editingReleaseId = 0;
        ReleaseTagBox.Text = "";
        ReleaseNameBox.Text = "";
        ReleaseActionButton.Content = "Create release";
    }

    private async void DeleteRelease_Click(object sender, RoutedEventArgs e)
    {
        if (((Button)sender).DataContext is not GitHubRelease release
            || RepositoryComboBox.SelectedItem is not GitHubRepository repository)
            return;

        try
        {
            await _api.DeleteReleaseAsync(repository.FullName, release.Id);
            if (_editingReleaseId == release.Id)
                CancelReleaseEdit_Click(sender, e);

            await RefreshReleasesAsync(repository.FullName);
            ShowToast("Release deleted", release.TagName);
        }
        catch (Exception ex)
        {
            ShowToast("Delete failed", ex.Message);
        }
    }

    private void ClearReleases_Click(object sender, RoutedEventArgs e)
    {
        _releases.Clear();
        _releaseItems.Clear();
        UpdateStats();
        ShowToast("Release list cleared", "Refresh to load releases from GitHub again. No releases were deleted.");
    }

    // ---------- Settings and accounts ----------

    private void StartupSetting_Toggled(object sender, RoutedEventArgs e)
    {
        if (!_settingsLoaded)
            return;

        App.Settings.RunAtStartup = RunAtStartupToggle.IsOn;
        App.Settings.Save();
        StartupService.SetEnabled(App.Settings.RunAtStartup);
    }

    private void SpeedLimit_Toggled(object sender, RoutedEventArgs e)
    {
        if (!_settingsLoaded)
            return;

        App.Settings.SpeedLimitEnabled = SpeedLimitToggle.IsOn;
        App.Settings.Save();
    }

    private void ApplySpeedLimit_Click(object sender, RoutedEventArgs e)
    {
        if (double.TryParse(SpeedLimitBox.Text.Trim(), out double value) && value > 0)
        {
            App.Settings.SpeedLimitKBps = value;
            App.Settings.SpeedLimitEnabled = true;
            SpeedLimitToggle.IsOn = true;
            App.Settings.Save();
            ShowToast("Speed limit applied", value + " KB/s per upload");
        }
        else
        {
            ShowToast("Invalid speed limit", "Enter a positive number in KB/s.");
        }
    }

    private void DarkThemeToggle_Toggled(object sender, RoutedEventArgs e)
    {
        if (_settingsLoaded)
            App.ApplyTheme(DarkThemeToggle.IsOn);
    }

    private void UseAccount_Click(object sender, RoutedEventArgs e)
    {
        if (((Button)sender).DataContext is SavedAccount account)
            LoggedOutAfterSwitch?.Invoke(this, new AuthSession(account.Method, account.Token, account.Login));
    }

    private void RemoveAccount_Click(object sender, RoutedEventArgs e)
    {
        if (((Button)sender).DataContext is SavedAccount account)
        {
            _accounts.Remove(account);
            SavedAccountsList.ItemsSource = _accounts.Accounts.ToList();
        }
    }

    private void RemoveCurrentAccount_Click(object sender, RoutedEventArgs e)
    {
        var current = _accounts.Accounts.FirstOrDefault(account => account.Token == _session.Token);
        if (current is not null)
        {
            _accounts.Remove(current);
            SavedAccountsList.ItemsSource = _accounts.Accounts.ToList();
        }

        LoggedOut?.Invoke(this, EventArgs.Empty);
    }

    private void Logout_Click(object sender, RoutedEventArgs e)
        => LoggedOut?.Invoke(this, EventArgs.Empty);

    // ---------- Copy helpers ----------

    private void CopyDirectLink_Click(object sender, RoutedEventArgs e)
        => CopyToClipboard(((UploadItem)((Button)sender).DataContext).DirectLink);

    private void CopyTagLink_Click(object sender, RoutedEventArgs e)
        => CopyToClipboard(((UploadItem)((Button)sender).DataContext).TagLink);

    private static void CopyToClipboard(string text)
    {
        var package = new DataPackage();
        package.SetText(text);
        Clipboard.SetContent(package);
    }
}
