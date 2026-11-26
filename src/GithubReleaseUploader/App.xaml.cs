using Microsoft.UI.Xaml;
using Microsoft.UI.Windowing;
using Microsoft.UI.Xaml.Media;
using Windows.Graphics;
using WColor = Windows.UI.Color;

namespace GithubReleaseUploader;

/// <summary>
/// Application entry point. Owns the glass window backdrop and theme switching.
/// </summary>
public partial class App : Application
{
    private Window? _window;

    /// <summary>The main application window (used by file pickers).</summary>
    public static Window? CurrentWindow { get; private set; }

    public static bool IsDarkTheme { get; private set; } = true;

    /// <summary>Application settings shared by the shell and the main window.</summary>
    public static Services.AppSettings Settings { get; } = Services.AppSettings.Load();

    private static readonly (string Key, byte A, byte R, byte G, byte B)[] DarkPalette =
    {
        ("AppAccentBrush", 255, 0x0F, 0x76, 0x6E),
        ("AccentTextBrush", 255, 0x5E, 0xEA, 0xD4),
        ("AccentSoftBrush", 0x33, 0x0F, 0x76, 0x6E),
        ("RimDarkBrush", 0x26, 0xFF, 0xFF, 0xFF),
        ("AppBackgroundBrush", 255, 0x0B, 0x0D, 0x16),
        ("AppSurfaceBrush", 255, 0x14, 0x18, 0x28),
        ("AppSurfaceAltBrush", 255, 0x1D, 0x23, 0x38),
        ("AppTextPrimaryBrush", 255, 0xF3, 0xF4, 0xFF),
        ("AppTextSecondaryBrush", 255, 0xB8, 0xBF, 0xD8),
        ("TextMutedBrush", 255, 0x82, 0x8B, 0xA8),
        ("TextBoxPlaceholderTextForeground", 255, 0x82, 0x8B, 0xA8),
        ("SuccessBrush", 255, 0x34, 0xD3, 0x99),
        ("WarningBrush", 255, 0xFB, 0xBF, 0x24),
        ("DangerBrush", 255, 0xF8, 0x71, 0x71),
        ("InfoBrush", 255, 0x60, 0xA5, 0xFA),
        ("ChipFillBrush", 0x33, 0x0F, 0x76, 0x6E),
        ("ProgressTrackBrush", 0x26, 0xFF, 0xFF, 0xFF),
        ("ShadowBrush", 0x99, 0x00, 0x00, 0x00),
        ("AmbientVioletBrush", 0x3A, 0x94, 0xA3, 0xB8),
        ("AmbientCyanBrush", 0x32, 0x6B, 0x72, 0x80),
        ("AmbientPinkBrush", 0x2A, 0x6B, 0x72, 0x80),
        ("AmbientBlueBrush", 0x26, 0x47, 0x55, 0x69)
    };

    private static readonly (string Key, byte A, byte R, byte G, byte B)[] LightPalette =
    {
        ("AppAccentBrush", 255, 0x0F, 0x76, 0x6E),
        ("AccentTextBrush", 255, 0x11, 0x5E, 0x59),
        ("AccentSoftBrush", 0x33, 0x0F, 0x76, 0x6E),
        ("RimDarkBrush", 0x1F, 0x24, 0x3B, 0x4A),
        ("AppBackgroundBrush", 255, 0xF4, 0xF6, 0xFD),
        ("AppSurfaceBrush", 255, 0xFF, 0xFF, 0xFF),
        ("AppSurfaceAltBrush", 255, 0xE9, 0xEC, 0xF7),
        ("AppTextPrimaryBrush", 255, 0x12, 0x17, 0x29),
        ("AppTextSecondaryBrush", 255, 0x45, 0x50, 0x6B),
        ("TextMutedBrush", 255, 0x72, 0x7C, 0x96),
        ("TextBoxPlaceholderTextForeground", 255, 0x72, 0x7C, 0x96),
        ("SuccessBrush", 255, 0x05, 0x96, 0x69),
        ("WarningBrush", 255, 0xD9, 0x77, 0x06),
        ("DangerBrush", 255, 0xDC, 0x26, 0x26),
        ("InfoBrush", 255, 0x25, 0x63, 0xEB),
        ("ChipFillBrush", 0x2E, 0x0F, 0x76, 0x6E),
        ("ProgressTrackBrush", 0x1F, 0x12, 0x17, 0x29),
        ("ShadowBrush", 0x2B, 0x1B, 0x23, 0x40),
        ("AmbientVioletBrush", 0x2F, 0x94, 0xA3, 0xB8),
        ("AmbientCyanBrush", 0x28, 0x6B, 0x72, 0x80),
        ("AmbientPinkBrush", 0x22, 0x6B, 0x72, 0x80),
        ("AmbientBlueBrush", 0x1E, 0x94, 0xA3, 0xB8)
    };

    /// <summary>
    /// Repaints the token brushes. Changing Application.RequestedTheme on an
    /// already loaded WinUI 3 tree is unreliable, so theme switching stays in
    /// our own palette instead.
    /// </summary>
    public static void ApplyTheme(bool dark)
    {
        IsDarkTheme = dark;
        if (Current is not App app)
            return;

        foreach (var token in dark ? DarkPalette : LightPalette)
        {
            if (app.Resources[token.Key] is SolidColorBrush brush)
                brush.Color = WColor.FromArgb(token.A, token.R, token.G, token.B);
        }

        WColor tint = dark ? WColor.FromArgb(0x99, 0x1C, 0x1F, 0x24) : WColor.FromArgb(0xA6, 0xF3, 0xF4, 0xF6);
        WColor strongTint = dark ? WColor.FromArgb(0xB3, 0x16, 0x1A, 0x20) : WColor.FromArgb(0xC4, 0xF3, 0xF4, 0xF6);
        WColor hostTint = dark ? WColor.FromArgb(0x66, 0x11, 0x14, 0x18) : WColor.FromArgb(0x8C, 0xF3, 0xF4, 0xF6);
        WColor fallback = dark ? WColor.FromArgb(0xF2, 0x1C, 0x1F, 0x24) : WColor.FromArgb(0xE6, 0xF3, 0xF4, 0xF6);

        SetAcrylic(app, "GlassPanelBrush", tint, fallback);
        SetAcrylic(app, "GlassPanelStrongBrush", strongTint, fallback);
        SetAcrylic(app, "GlassSidebarBrush", strongTint, fallback);
        SetAcrylic(app, "GlassHostBrush", hostTint, fallback);

        if (app.Resources["RimGradientBrush"] is LinearGradientBrush rim && rim.GradientStops.Count == 3)
        {
            rim.GradientStops[0].Color = dark
                ? WColor.FromArgb(0x7F, 0xFF, 0xFF, 0xFF)
                : WColor.FromArgb(0xCC, 0xFF, 0xFF, 0xFF);
            rim.GradientStops[1].Color = dark
                ? WColor.FromArgb(0x4D, 0xFF, 0xFF, 0xFF)
                : WColor.FromArgb(0x8C, 0xFF, 0xFF, 0xFF);
            rim.GradientStops[2].Color = dark
                ? WColor.FromArgb(0x26, 0xFF, 0xFF, 0xFF)
                : WColor.FromArgb(0x1F, 0x24, 0x3B, 0x4A);
        }

        if (app.Resources["TopHighlightBrush"] is LinearGradientBrush highlight
            && highlight.GradientStops.Count == 2)
        {
            highlight.GradientStops[0].Color = dark
                ? WColor.FromArgb(0x7F, 0xFF, 0xFF, 0xFF)
                : WColor.FromArgb(0xCC, 0xFF, 0xFF, 0xFF);
        }

        StyleTitleBar(dark);
    }

    private static void SetAcrylic(App app, string key, WColor tint, WColor fallback)
    {
        if (app.Resources[key] is not AcrylicBrush brush)
            return;

        brush.TintColor = tint;
        brush.FallbackColor = fallback;
    }

    /// <summary>Mica sits behind the window; the ambient texture sits above it.</summary>
    private static void ApplyBackdrop(Window window)
        => window.SystemBackdrop = new MicaBackdrop();

    private static void StyleTitleBar(bool dark)
    {
        if (CurrentWindow is null)
            return;

        var bar = CurrentWindow.AppWindow.TitleBar;
        bar.ExtendsContentIntoTitleBar = false;

        WColor barColor = dark ? WColor.FromArgb(255, 0x14, 0x18, 0x28)
                               : WColor.FromArgb(255, 0xEE, 0xF0, 0xFA);
        bar.BackgroundColor = barColor;
        bar.InactiveBackgroundColor = barColor;
        bar.ButtonBackgroundColor = barColor;
        bar.ButtonInactiveBackgroundColor = barColor;
        bar.ButtonForegroundColor = dark ? WColor.FromArgb(255, 0xF3, 0xF4, 0xFF)
                                         : WColor.FromArgb(255, 0x12, 0x17, 0x29);
        bar.ButtonHoverBackgroundColor = dark ? WColor.FromArgb(40, 255, 255, 255)
                                              : WColor.FromArgb(35, 0x0F, 0x76, 0x6E);
        bar.ButtonHoverForegroundColor = dark ? WColor.FromArgb(255, 0xFF, 0xFF, 0xFF)
                                              : WColor.FromArgb(255, 0x12, 0x17, 0x29);
    }

    /// <summary>Initializes the singleton application object.</summary>
    public App()
    {
        InitializeComponent();
        RequestedTheme = ApplicationTheme.Dark;
    }

    /// <summary>Invoked when the application is launched.</summary>
    protected override void OnLaunched(LaunchActivatedEventArgs args)
    {
        _window = new MainWindow();
        CurrentWindow = _window;

        ApplyBackdrop(_window);
        StyleTitleBar(IsDarkTheme);

        var size = new SizeInt32(1280, 800);
        _window.AppWindow.Resize(size);
        var work = DisplayArea.Primary?.WorkArea;
        if (work is not null)
        {
            _window.AppWindow.Move(new PointInt32(
                (work.Value.Width - size.Width) / 2,
                (work.Value.Height - size.Height) / 2));
        }

        _window.Activate();
    }
}
