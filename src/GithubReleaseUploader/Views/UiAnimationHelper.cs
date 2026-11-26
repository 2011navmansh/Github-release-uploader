using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Media;
using Microsoft.UI.Xaml.Media.Animation;

namespace GithubReleaseUploader.Views;

/// <summary>
/// Hover affordance for buttons. Motion is short and only follows pointer
/// intent; nothing animates on its own.
/// </summary>
public static class UiAnimationHelper
{
    public static void AddHoverEffect(params Button[] buttons)
    {
        foreach (var button in buttons)
        {
            button.RenderTransform = new ScaleTransform { ScaleX = 1, ScaleY = 1 };
            button.PointerEntered += (_, _) => Animate(button, 1.03);
            button.PointerExited += (_, _) => Animate(button, 1.0);
            button.PointerPressed += (_, _) => Animate(button, 0.98);
        }
    }

    private static void Animate(Button button, double scale)
    {
        if (button.RenderTransform is not ScaleTransform transform)
            return;

        var storyboard = new Storyboard();
        foreach (string property in new[] { "ScaleX", "ScaleY" })
        {
            var animation = new DoubleAnimation
            {
                To = scale,
                Duration = new Duration(TimeSpan.FromMilliseconds(120))
            };
            storyboard.Children.Add(animation);
            Storyboard.SetTarget(animation, transform);
            Storyboard.SetTargetProperty(animation, property);
        }

        storyboard.Begin();
    }
}
