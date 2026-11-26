using GithubReleaseUploader.Models;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;

namespace GithubReleaseUploader.Views;

/// <summary>
/// Upload setup as an in-app glass overlay instead of a ContentDialog.
/// This avoids the WinUI 3 acrylic dialog repaint bug entirely.
/// </summary>
public sealed partial class UploadSetupPanel : UserControl
{
    public event EventHandler<(string Tag, string Title)>? Started;
    public event EventHandler? Cancelled;

    private const string Alphabet = "abcdefghijklmnopqrstuvwxyz0123456789";
    private readonly SetupModel _model = new();

    private sealed class SetupModel : ObservableObject
    {
        private string _tagName = "";
        private string _releaseTitle = "";

        public string TagName
        {
            get => _tagName;
            set => SetProperty(ref _tagName, value);
        }

        public string ReleaseTitle
        {
            get => _releaseTitle;
            set => SetProperty(ref _releaseTitle, value);
        }
    }

    public UploadSetupPanel()
    {
        InitializeComponent();
        DataContext = _model;
    }

    public void Configure(IEnumerable<DroppedFile> files, IEnumerable<string>? existingTags)
    {
        FilesList.ItemsSource = files.ToList();
        _model.TagName = "v" + DateTime.UtcNow.ToString("yyyyMMdd-HHmm");
        _model.ReleaseTitle = "Release " + DateTime.UtcNow.ToString("yyyy-MM-dd");

        var tags = existingTags?.Take(10).ToList() ?? new List<string>();
        ExistingTagsText.Text = tags.Count > 0
            ? "Existing tags: " + string.Join(", ", tags) + ". A new tag is created if the name is not found."
            : "The tag will be created if it does not exist.";
    }

    private void RandomTag_Click(object sender, RoutedEventArgs e)
        => _model.TagName = "v" + RandomString(8);

    private void RandomRelease_Click(object sender, RoutedEventArgs e)
        => _model.ReleaseTitle = "Release " + RandomString(8);

    private void Start_Click(object sender, RoutedEventArgs e)
        => Started?.Invoke(this, (_model.TagName.Trim(), _model.ReleaseTitle.Trim()));

    private void Cancel_Click(object sender, RoutedEventArgs e)
        => Cancelled?.Invoke(this, EventArgs.Empty);

    private static string RandomString(int length)
    {
        Span<char> value = stackalloc char[length];
        for (int i = 0; i < length; i++)
            value[i] = Alphabet[Random.Shared.Next(Alphabet.Length)];

        return new string(value);
    }
}
