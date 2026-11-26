# Release Uploader

A native Windows desktop app for publishing local files to GitHub Releases.

The current build is the **Glass Edition**. It keeps the original GitHub sign-in, repository, release, search, upload, queue and settings behaviour, with a rebuilt glass interface and a new upload workflow.

---

## What it does

Release Uploader signs in to GitHub, loads your repositories, and uploads files as assets to a release. Each file becomes its own task. Tasks run one at a time, in the order you add them, and the next one starts automatically when the current one finishes.

A normal session looks like this:

1. Sign in with a personal access token, browser OAuth, or device code.
2. Repositories load automatically for the signed-in account.
3. In the Uploads workspace, choose a target repository.
4. Add files with the file picker or by dropping them anywhere on the window.
5. Review the setup panel: tag name, release title, and file list with sizes.
6. Press Start. Files are queued and uploaded one by one.
7. Watch live progress, speed, remaining data, and estimated time.
8. Copy the direct download link or the release tag link when done.

---

## Features

### GitHub

- Sign in with a personal access token.
- Sign in through the browser using OAuth with a loopback callback.
- Sign in with a device code: the app shows a one-time code, opens GitHub, and finishes sign-in after approval.
- Saved accounts with one-click switching.
- Remove the active saved account from Settings.
- OAuth client ID from an environment variable, `oauth.json`, the login dialog, or the built-in public GitHub CLI ID.

### Repositories and releases

- Load repositories for the signed-in user.
- Search by file name across all repositories and all releases.
- Browse releases for the selected repository.
- Create a release, edit a release title, and delete a release.
- Clear the displayed release list without deleting anything on GitHub.

### Uploads

- Add files with a picker or by dragging them onto any part of the window.
- Animated drop confirmation while dragging.
- Setup panel for tag name and release title, both with a Random button.
- Existing tags are reused. A new tag is created when the name is not found.
- File list shows each name and size before starting.
- Each file is a separate upload task.
- Uploads run sequentially, which avoids GitHub 422 conflicts when several files share one tag.
- Live progress bar, speed, remaining bytes, and ETA per file.
- Pause, resume, retry, cancel, and remove per file.
- Pause all, resume all, retry all, clear finished, and clear all from the queue header.
- Filter the queue by All, Active, or Finished.
- Dashboard figures: active, completed, failed, uploaded bytes, and live speed.
- In-app notifications for completed and failed uploads.
- Copy the direct asset download link or the release tag link after completion.
- Optional upload speed limit in KB/s.

### Settings

- Light and dark appearance.
- Run at Windows startup.
- Upload speed limit.
- Masked token display.
- Saved account list with Use and Remove actions.
- Switch account or log out.
- Remove this account for the active login.

---

## Interface

The app opens on a sign-in screen with a brand column and a glass sign-in card. The sign-in method is chosen inside the card; a browser or device-code sign-in can be cancelled at any time and always returns to a usable form. After login, the main window uses a top navigation bar with four workspaces.

- **Uploads**: a Prepare column on the left for repository selection and the drop zone, and a Queue column on the right for figures, bulk actions, and the upload list.
- **Search**: a large search field and results showing file name, size, tag, and repository.
- **Releases**: a form for creating or editing a release, plus the release list.
- **Settings**: appearance, startup, speed limit, and accounts in a two-column card layout.

The upload setup screen is a custom in-app glass overlay rather than a system dialog. This keeps text updates immediate and gives full control over the visual design.

---

## Data and privacy

Local data is stored in the user profile, not in the app folder:

```text
C:\Users\<user>\AppData\Local\GithubReleaseUploader\
  accounts.json    Saved accounts, original format preserved.
  settings.json    Settings, original format preserved.
  uploads.json     Upload history, new in this build.
```

Because no tokens live in the app folder, the portable folder and the installer contain no account data. Sharing either one gives another person a fresh login screen. On the same PC, saved accounts still appear because they come from the local profile.

Upload history keeps up to 200 finished or failed uploads and is restored on the next launch.

---

## Design

The visual language is restrained glass:

- One solid teal accent, `#0F766E`, used for primary actions and live figures.
- Mica window backdrop, with acrylic glass panels above a monochrome slate texture.
- Two glass tiers for panels, plus a sidebar tier.
- Small radius set: 14 for cards, 12 for sections, 8 for controls.
- Bright top rim on primary panels, quiet border elsewhere.
- Short hover and drag motion, with no looping animation.
- Light and dark appearances both keep text readable over the busiest part of the backdrop.

The full direction, token table, and reasoning are in [DESIGN.md](DESIGN.md).

---

## Getting the app

### Portable

```text
C:\Users\2011\Videos\GithubReleaseUploader-GlassEdition\
C:\Projects\Github relese Upladoer\GithubReleaseUploader-GlassEdition\
C:\Projects\Github relese Upladoer\GithubReleaseUploader-GlassEdition.zip
```

Run `GithubReleaseUploader.exe` from inside its folder. The EXE depends on the DLLs, `.xbf`, `.pri`, and icon files beside it, so keep the folder intact.

### Installer

```text
C:\Projects\Github relese Upladoer\GithubReleaseUploader-Installer.exe
```

This is a standard Inno Setup wizard. It requests administrator rights, installs to `C:\Program Files\GithubReleaseUploader`, creates a Start Menu shortcut named **Release Uploader**, can also create a desktop shortcut, and registers an uninstall entry in Windows Settings.

Uninstall from Settings, Apps, or by running the installer with `--uninstall` as administrator.

The installer script is [Installer/ReleaseUploader.iss](Installer/ReleaseUploader.iss).

---

## Configuration

### OAuth

The app works with the public GitHub CLI client ID by default. To use your own OAuth App:

- Create an OAuth App at github.com/settings/developers.
- Set the callback URL to `http://127.0.0.1`.
- Put the client ID in `oauth.json` beside the app, the `GITHUB_OAUTH_CLIENT_ID` environment variable, or paste it into the login dialog.

### Personal access token

Create a token with `repo` scope at github.com/settings/tokens and choose the token option in the login dialog.

### Speed limit

In Settings, enable Limit upload speed and enter a value in KB/s. Press Apply speed limit. The throttle is applied to the upload stream.

---

## Source layout

```text
src/GithubReleaseUploader/
  App.xaml, App.xaml.cs            Theme tokens, styles, Mica backdrop, theme repaint
  MainWindow.xaml(.cs)             Root window, ambient mesh, login-to-shell swap
  Models/                          Session, dropped file, upload item, DTOs, history entry
  Services/GitHubAuthService.cs    Token, browser OAuth, device code
  Services/GitHubApiClient.cs      Repositories, releases, uploads, search
  Services/GitHubConfig.cs         OAuth client ID sources
  Services/UploadService.cs        Upload execution, telemetry, cancellation
  Services/UploadHistoryService.cs uploads.json
  Services/AccountStore.cs         accounts.json
  Services/AppSettings.cs          settings.json
  Services/StartupService.cs       Windows Run key
  Views/LoginView.xaml(.cs)        Sign-in screen
  Views/LoginDialog.xaml(.cs)      Legacy method dialog, no longer used by the login view
  Views/ShellView.xaml(.cs)        Navigation, workspaces, queue, stats, bulk controls
  Views/UploadSetupPanel.xaml(.cs) Custom glass upload setup overlay
  Views/ToastNotification.xaml(.cs)
  Views/UiAnimationHelper.cs
  Views/BoolToVisibilityConverter.cs
  Icons/                           Logo, gear icon, ambient mesh texture
```

`design-backup/` contains the original XAML files from before the rebuild.

---

## Notes

- System tray support is not present. It was removed earlier after crashing on this machine.
- The portable version must stay in its folder.
- The installer needs administrator rights because it writes under Program Files.
- `UploadSetupDialog` and `LoginDialog` remain in source as legacy files. The running app uses `UploadSetupPanel` and the inline login form.
- An MSIX manifest is included for future packaging, but no MSIX package is produced by this setup.

---

## License

MIT is the recommended license for this project.
