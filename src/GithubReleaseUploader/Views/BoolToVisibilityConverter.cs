using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Data;

namespace GithubReleaseUploader.Views;

/// <summary>Boolean to Visibility, used for error rows in list templates.</summary>
public sealed class BoolToVisibilityConverter : IValueConverter
{
    public object Convert(object value, Type targetType, object parameter, string language)
        => value is bool visible && visible ? Visibility.Visible : Visibility.Collapsed;

    public object ConvertBack(object value, Type targetType, object parameter, string language)
        => value is Visibility visibility && visibility == Visibility.Visible;
}
