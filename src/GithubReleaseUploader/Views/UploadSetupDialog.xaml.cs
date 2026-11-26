using GithubReleaseUploader.Models;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Media;

namespace GithubReleaseUploader.Views;

/// <summary>Tag, release title and file review before an upload starts.</summary>
public sealed partial class UploadSetupDialog : ContentDialog
{
    private const string Alphabet = "abcdefghijklmnopqrstuvwxyz0123456789";
    private readonly DialogModel _model = new();

    private sealed class DialogModel : ObservableObject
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

    public UploadSetupDialog(IEnumerable<DroppedFile> files, IEnumerable<string>? existingTags = null)
    {
        InitializeComponent();
        DataContext = _model;
        FilesList.ItemsSource = files.ToList();
        _model.TagName = "v" + DateTime.UtcNow.ToString("yyyyMMdd-HHmm");
        _model.ReleaseTitle = "Release " + DateTime.UtcNow.ToString("yyyy-MM-dd");

        var tags = existingTags?.Take(10).ToList() ?? new List<string>();
        ExistingTagsText.Text = tags.Count > 0
            ? "Existing tags: " + string.Join(", ", tags) + ". A new tag is created if the name is not found."
            : "The tag will be created if it does not exist.";

        Loaded += (_, _) =>
        {
            if (GetTemplateChild("PrimaryButton") is Button primary)
            {
                primary.Background = (Brush)Application.Current.Resources["AppAccentBrush"];
                primary.Foreground = new SolidColorBrush(Windows.UI.Color.FromArgb(255, 255, 255, 255));
                primary.CornerRadius = new CornerRadius(8);
            }
        };
    }

    public string TagName => _model.TagName.Trim();
    public string ReleaseTitle => _model.ReleaseTitle.Trim();

    private void RandomTag_Click(object sender, RoutedEventArgs e)
        => _model.TagName = "v" + RandomString(8);

    private void RandomRelease_Click(object sender, RoutedEventArgs e)
        => _model.ReleaseTitle = "Release " + RandomString(8);

    private static string RandomString(int length)
    {
        Span<char> value = stackalloc char[length];
        for (int i = 0; i < length; i++)
            value[i] = Alphabet[Random.Shared.Next(Alphabet.Length)];

        return new string(value);
    }
}
