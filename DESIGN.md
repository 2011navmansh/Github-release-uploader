# Design direction

Reading this as: a desktop release-upload workspace for a single GitHub user,
in a restrained glass and premium style, dial **ENERGY 2 / RHYTHM 1 / MOTION 1**.

The visual language is quiet: solid dark neutral base, one violet accent, a
soft ambient texture behind translucent panels, and short motion only when a
pointer or a state change asks for it.

## Decisions and reasons

| Decision | Reason |
| --- | --- |
| Single solid accent (`#0F766E` teal) | One non-default focal colour, with white button text at 5.47:1 contrast. No blue-to-purple gradient treatment. |
| Two glass tiers (`GlassPanelBrush`, `GlassPanelStrongBrush`) | Depth comes from tier and spacing, not from stacking more blur on every surface. |
| Monochrome slate backdrop texture | Glass needs something behind it. A neutral texture gives refraction without coloured AI-style glows. |
| 14 / 12 / 8 radius set | Cards, sections and controls read as different levels. Not every element is a pill. |
| Top navigation instead of a sidebar | The workspace has four destinations; a horizontal bar leaves the full window width for the queue. |
| Prepare / Queue split in Uploads | The user's decision is "which files and which tag", then "what is happening" on the right. Two columns follow that order. |
| Login split column | Brand context and the sign-in action are separate tasks; the form gets its own glass panel. |
| Plain text labels, no glyph badges | Labels carry the meaning without decorative emoji or generic status dots. |
| Motion only on hover and drop | Motion confirms intent and drag state. Nothing pulses forever. |

The owner explicitly asked for glassmorphism across the app. The anti-slop
dose cap on simultaneous glass surfaces is knowingly overridden; restraint is
kept through flat typography, few colours and no decorative loops instead.

## Tokens

Semantic colours live in `App.xaml` theme dictionaries (`Default` = light,
`Dark` = dark). Components reference tokens, never raw hex.

- Surfaces: `AppBackground`, `AppSurface`, `GlassTintColor`, `GlassAltTintColor`, `GlassFallbackColor`
- Edges: `RimLightColor`, `GlassStrokeColor`, `RimDarkColor`, `RimGradientBrush`
- Foregrounds: `AppTextPrimary`, `AppTextSecondary`, `AppTextMuted`
- Status: `SuccessColor`, `WarningColor`, `DangerColor`, `InfoColor`
- Accent: `AppAccentColor`, `AccentSoftColor`, `AmbientVioletColor`, `AmbientCyanColor`

## Glass recipe

1. Window backdrop: Mica (`App.ApplyBackdrop`).
2. Backdrop texture: `Icons/Ambient Mesh.png`, stretched behind all views.
3. Panel: acrylic tint plus luminosity opacity, one-pixel rim gradient, and a
   top highlight line only on primary panels.
4. Children of a glass panel stay transparent. Spacing and type weight divide
   them, never a second bordered box.

## Accessibility

- Every control has a visible text label; the only icon-only controls keep
  their original captions in the XAML.
- Status uses colour and text (`Completed`, `Failed`), never colour alone.
- Both appearances are driven by `ThemeResource`, so the toggle repaints every
  token without a code path per control.
- WinUI's native focus visuals and keyboard tab order are left intact.
- No animation repeats on its own. Hover scale is 120 ms; drag confirmation is
  180 to 220 ms.

## QA checklist

- [ ] Build succeeds with no warnings.
- [ ] Login view renders with the soft backdrop and no hard ellipse edges.
- [ ] Saved accounts load from the original `accounts.json`.
- [ ] Uploads, Search, Releases and Settings panels each open from the top bar.
- [ ] Queue filters and bulk actions change only the in-memory queue as intended.
- [ ] "Clear list" in Releases does not call the GitHub delete API.
- [ ] Upload history is written to `uploads.json` and reloaded on restart.
- [ ] Light and dark modes both keep text readable over the busiest backdrop area.
- [ ] No decorative emoji, invented numbers or dead controls.
