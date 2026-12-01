# Release Uploader

> **Publish GitHub Releases from a fast, focused Windows desktop app.**
>
> Drop files, pick a tag, and watch live speed, progress and ETA — without leaving the desktop.

| | |
| --- | --- |
| **Application** | Release Uploader |
| **Version** | 2.0.0 |
| **Platform** | Windows 10 / 11 (x64) |
| **Built with** | Tauri 2 · Rust · React 18 · TypeScript · Tailwind CSS · Framer Motion |
| **Developer / Credit** | **Navmansh sen** |

---

## Table of contents

- [Why Release Uploader](#why-release-uploader)
- [Highlights](#highlights)
- [First-run experience](#first-run-experience)
- [Video tutorial](#video-tutorial)
- [Complete feature list](#complete-feature-list)
  - [Authentication](#authentication)
  - [Dashboard](#dashboard)
  - [Upload workflow](#upload-workflow)
  - [Upload controls](#upload-controls)
  - [Bandwidth control](#bandwidth-control)
  - [Releases manager](#releases-manager)
  - [Repositories & auth](#repositories--auth)
  - [Transfer logs](#transfer-logs)
  - [Account & settings](#account--settings)
  - [Appearance & window](#appearance--window)
- [Screenshots](#screenshots)
- [Technical architecture](#technical-architecture)
- [Tauri command surface](#tauri-command-surface)
- [Configuration reference](#configuration-reference)
- [Local data](#local-data)
- [Install & build](#install--build)
- [Regenerating the logo and icons](#regenerating-the-logo-and-icons)
- [Troubleshooting](#troubleshooting)
- [Credits](#credits)

---

## Why Release Uploader

Most release tooling lives in a terminal or a browser tab. This app puts the whole publishing flow in one native window:

- **No context switching.** Authenticate once, pin your repositories, and publish from one dashboard.
- **Real-time feedback.** Progress, transfer speed and ETA stream directly from the Rust upload worker.
- **Control under load.** Throttle uploads so your connection stays responsive while binaries upload.
- **Nothing lost.** History, accounts, pinned repositories and preferences persist between launches.
- **Clean and quiet.** Restrained light and dark themes, tabular numbers, no decorative noise.

---

## Highlights

- Token **or** device-code sign-in, with multiple saved accounts.
- Window-wide drag and drop with a spring-animated overlay for single or many files.
- Pre-upload modal with file summary, random tag/title, branch and release mode.
- Automatic release creation, optional asset overwrite and SHA-256 sidecar uploads.
- Copy direct download links or tag links with one click and toast confirmation.
- Four-metric dashboard, live transfer monitor, repository switcher and activity table.
- Releases manager with cross-repository asset search.
- Transfer logs with full status history.
- Bandwidth presets plus a custom KB/s limiter.
- Custom title bar, light/dark themes and native window controls.
- **Privacy mode** (on by default) hides tokens and OAuth client IDs so screen recordings cannot expose them; account names stay visible. Toggle from the title bar or Account & settings.
- First-run GitHub CLI provisioning for terminal use.

---

## First-run experience

The setup is intentionally short:

1. **Installer environment check.** The NSIS installer runs a bundled PowerShell script after copying files. If `gh` (GitHub CLI) is missing, it is installed silently with `winget`. MSI and dev builds run the same check from inside the app.
2. **Login screen.** With no saved account, the app opens on a split-panel sign-in screen. Choose **Token** and paste a personal access token with `repo` scope, or choose **Device code** and approve the code on github.com.
3. **Dashboard.** After a successful sign-in, every subsequent launch opens straight into the workspace.

> **Note:** Uploads go through the app's own GitHub REST API client in Rust. The GitHub CLI is provisioned for your terminal and for environment parity — uploads do not depend on it.

If the CLI could not be installed during setup, the login screen shows a **GitHub CLI — Not installed** row with an **Install CLI** button. Failures write details to `%TEMP%\release-uploader-gh-bootstrap.log`.

---

## Video tutorial

A short walkthrough of signing in and starting your first upload:

- [▶ Watch the tutorial video (MP4, ~108 MB)](https://www.modelscope.ai/datasets/navmansh/dataset-stream-one-308/resolve/master/export-1796123975251.mp4)
- [Browse the dataset files on ModelScope](https://www.modelscope.ai/datasets/navmansh/dataset-stream-one-308/files)

The video is hosted on ModelScope; the link opens the real MP4 and plays it in the browser.

---

## Complete feature list

### Authentication

- **Personal access token** — paste a token with `repo` scope; it is validated against the GitHub API before the session is saved.
- **Device code (OAuth)** — supply an OAuth client ID, receive a code, open the verification page and let the backend poll until approval.
- **Saved accounts** — multiple sign-ins stored locally with method, login, token and added timestamp.
- **One-click switching** between accounts from the login screen, Repositories view or Settings.
- **Masked tokens** everywhere in the UI.
- **Cancel sign-in** while device-code polling is in progress.
- **Sign out** at any time from the sidebar/account area.

### Dashboard

The main workspace is a dense, readable dashboard:

- **Four metric cards**
  - Total releases created
  - Total data uploaded
  - Live upload speed
  - Active / queued uploads
- **Repository switcher** with pinned repos, quick add and unpin.
- **Drop zone** that accepts files from anywhere in the window or opens the native file picker.
- **Live transfer card** with animated waveform, speed, ETA, file size and current asset.
- **Uploads activity table** with status pills, progress bars, speed, ETA and row actions.
- **Quick toggles** for auto-publish, asset overwrite, SHA-256 checksums and automatic link copying.
- **Bottom row** with bandwidth control, six-day release telemetry and connected-account summary.
- **Global search** in the title bar (`Ctrl K`) filters the activity table by file, tag or repository.

### Upload workflow

1. Drop files or click **Browse files**.
2. Review the generated file list in the setup modal.
3. Confirm or randomise the **release tag** and **title**.
4. Choose the **branch** and release mode:
   - **Latest** — published immediately
   - **Draft** — kept as a draft
   - **Pre-release** — marked as a pre-release
5. Select **Start upload**.

The backend then:

- Ensures the release exists, creating it if the tag is new.
- Deletes an existing same-name asset when **Overwrite Assets** is enabled.
- Streams the file from disk to GitHub with chunked progress events.
- Optionally generates and uploads a `.sha256` sidecar.
- Records a history entry and copies the direct link when **Auto-Copy Link** is on.

### Upload controls

| Action | What it does |
| --- | --- |
| Start | Starts the next queued upload, or resumes paused/canceled items |
| Pause | Cancels the active transfer and marks it paused |
| Resume | Requeues a paused or canceled transfer from the beginning |
| Retry | Requeues failed transfers |
| Cancel | Stops a transfer and marks it canceled |
| Remove | Removes an item from the queue and its history entry |
| Clear | Clears all finished uploads and history |
| Copy link | Copies the direct CDN download URL |
| Open release | Opens the release page in your browser |

Statuses: **queued**, **uploading**, **completed**, **canceled**, **paused**, **failed**.

### Bandwidth control

- Presets: **Unlimited**, **5 MB/s**, **10 MB/s**, **25 MB/s**.
- Custom limit in **KB/s per upload**.
- Toggle to enable/disable throttling.
- Live throughput readout across all active transfers.
- Throttling happens between chunks in the Rust worker, so changes apply without restarting an upload.

### Releases manager

- Create or edit a release for the selected repository.
- Delete releases from GitHub.
- Inspect assets and their sizes.
- Search files across all repositories and releases.
- Copy direct download links or tag links from search results.
- Refresh or clear the displayed release list.

### Repositories & auth

- Load repositories for the signed-in account.
- Pin repositories and switch the active target from the dashboard bar.
- Add a repository manually with `owner/repo`.
- Manage the OAuth client ID.
- View, switch and remove saved accounts.
- Configure run-at-Windows-startup.

### Transfer logs

- Full history of completed and failed transfers.
- File name, repository, tag, size, status and completion time.
- Error messages for failed uploads.
- Copy direct links or tag links from any record.
- Clear individual entries or the entire history.

### Account & settings

- Dark / light appearance toggle.
- Run at Windows startup.
- Minimize to tray and close to tray flags.
- Current masked token.
- Saved-account management and sign out.

### Appearance & window

- Frameless window with a custom title bar and native minimize / maximize / close buttons.
- Opaque surfaces with a subtle native shadow — no transparent glass layering.
- Semantic colour tokens keep contrast consistent in both themes.
- Inter variable font with tabular figures for sizes, speeds, percentages and ETAs.
- Spring-animated modal and drag overlay, quiet micro-interactions elsewhere.
- Thin custom scrollbars and clear empty states.

---

## Screenshots

<p align="center">
  <img src="docs/images/logo.png" alt="Release Uploader — Navmansh sen" width="720" />
</p>

> Real captures from the application in both themes. Upload screens use sample release data so the interface can be seen in action.

### Login / first run

| Dark mode | Light mode |
| --- | --- |
| ![Login screen in dark mode](docs/images/login-dark.png) | ![Login screen in light mode](docs/images/login-light.png) |

### Dashboard

| Dark mode | Light mode |
| --- | --- |
| ![Dashboard in dark mode](docs/images/dashboard-dark.png) | ![Dashboard in light mode](docs/images/dashboard-light.png) |

### Uploads activity table

| Dark mode | Light mode |
| --- | --- |
| ![Uploads activity in dark mode](docs/images/uploads-table-dark.png) | ![Uploads activity in light mode](docs/images/uploads-table-light.png) |

### Drag and drop overlay

| Dark mode | Light mode |
| --- | --- |
| ![Drag overlay in dark mode](docs/images/drag-overlay-dark.png) | ![Drag overlay in light mode](docs/images/drag-overlay-light.png) |

### Release setup modal

| Dark mode | Light mode |
| --- | --- |
| ![Release setup modal in dark mode](docs/images/setup-modal-dark.png) | ![Release setup modal in light mode](docs/images/setup-modal-light.png) |

### Releases manager

| Dark mode | Light mode |
| --- | --- |
| ![Releases manager in dark mode](docs/images/releases-dark.png) | ![Releases manager in light mode](docs/images/releases-light.png) |

### Repositories and auth

| Dark mode | Light mode |
| --- | --- |
| ![Repositories and auth in dark mode](docs/images/repos-auth-dark.png) | ![Repositories and auth in light mode](docs/images/repos-auth-light.png) |

### Transfer logs

| Dark mode | Light mode |
| --- | --- |
| ![Transfer logs in dark mode](docs/images/logs-dark.png) | ![Transfer logs in light mode](docs/images/logs-light.png) |

### Bandwidth settings

| Dark mode | Light mode |
| --- | --- |
| ![Bandwidth settings in dark mode](docs/images/bandwidth-dark.png) | ![Bandwidth settings in light mode](docs/images/bandwidth-light.png) |

### Account and settings

| Dark mode | Light mode |
| --- | --- |
| ![Account and settings in dark mode](docs/images/settings-dark.png) | ![Account and settings in light mode](docs/images/settings-light.png) |

---

## Technical architecture

```
React 18 + TypeScript + Vite
        │
        ├── Zustand store        all UI state and orchestration
        ├── Tailwind CSS         semantic design tokens
        ├── Framer Motion        modal, overlay and toast motion
        └── Tauri invoke/event   typed API + progress channel
                    │
Rust / Tauri 2 backend
        ├── commands.rs          command surface, upload engine
        ├── github.rs            GitHub REST API client
        ├── cli.rs               GitHub CLI detect + bootstrap
        ├── persistence.rs       JSON settings/accounts/history
        └── models.rs            serde contracts
```

Upload progress is emitted from Rust through a Tauri `Channel<UploadProgressPayload>` and coalesced to one React update per animation frame for smooth rendering even with many files.

---

## Tauri command surface

| Group | Commands |
| --- | --- |
| Environment | `check_gh_cli`, `install_gh_cli` |
| Authentication | `login_with_token`, `start_device_login`, `cancel_sign_in`, `get_accounts`, `add_account`, `remove_account` |
| Repositories & releases | `list_repositories`, `add_repository`, `list_releases`, `ensure_release`, `update_release`, `delete_release`, `delete_asset`, `search_files` |
| Uploads | `upload_asset`, `cancel_upload`, `generate_checksum`, `file_info` |
| Settings & history | `get_settings`, `save_settings`, `get_history`, `record_history`, `remove_history`, `clear_history`, `get_rate_limit`, `get_client_id`, `set_client_id` |

`src-tauri/capabilities/default.json` grants the main window core window controls, `dialog:allow-open`, `opener:allow-open-url` and clipboard write access — nothing more.

---

## Configuration reference

### OAuth client ID

Resolution order:

1. Environment variable `GITHUB_OAUTH_CLIENT_ID`
2. `oauth.json` beside the executable:

   ```json
   { "ClientId": "YOUR_OAUTH_CLIENT_ID" }
   ```

   Start from `src-tauri/oauth.example.json`.
3. Built-in fallback client ID compiled into Rust.

It can also be entered in the login screen and saved with `set_client_id`, which writes `oauth.json` beside the executable.

### Bundle metadata

- `src-tauri/tauri.conf.json` — product name, version, identifier, window settings, publisher, NSIS hook and bundled bootstrap script.
- `src-tauri/Cargo.toml` — crate version and author.
- Publisher: **Navmansh sen**.

---

## Local data

State lives in the Tauri app data directory:

| File | Contents |
| --- | --- |
| `accounts.json` | Saved GitHub accounts (method, login, token, added date) |
| `settings.json` | Startup, tray and speed-limit preferences |
| `uploads.json` | Transfer history entries |
| `oauth.json` | Saved OAuth client ID, next to the executable |

UI-only preferences — theme, privacy mode, pinned repositories and quick toggles — are stored in `localStorage` under `ru.theme`, `ru.privacy`, `ru.pinnedRepos` and `ru.quick`.

---

## Install & build

```powershell
npm install
npm run dev          # Vite dev server
npm run tauri dev    # Desktop app in development mode
npm run tauri build  # Production build and Windows installers
```

Outputs:

```text
src-tauri/target/release/github-release-uploader.exe
src-tauri/target/release/bundle/nsis/Release Uploader_2.0.0_x64-setup.exe
src-tauri/target/release/bundle/msi/Release Uploader_2.0.0_x64_en-US.msi
```

The NSIS installer runs the GitHub CLI bootstrap after copying files. MSI installs use the in-app fallback.

---

## Regenerating the logo and icons

```powershell
node scripts/render-mark.mjs      # renders scripts/github-mark.png
python scripts/generate-icons.py  # writes src-tauri/icons/*
```

`render-mark.mjs` uses `@resvg/resvg-js`; `generate-icons.py` uses Pillow.

The screenshots in the Screenshots section were captured with:

```powershell
powershell -File scripts\capture-screenshots.ps1
python scripts\prepare-readme-images.py
```

The capture script drives the app through every screen in both themes and writes PNGs to `docs/images/`. `prepare-readme-images.py` builds the README logo banner and crops the activity-table views.

---

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| “Device login needs an OAuth client ID” | Set `GITHUB_OAUTH_CLIENT_ID`, add `oauth.json` beside the executable, or enter one on the login screen. |
| GitHub CLI shows *Not installed* | Re-run the installer or click **Install CLI**. Details: `%TEMP%\release-uploader-gh-bootstrap.log`. |
| GitHub API errors or rate limits | Check the rate-limit indicator on the dashboard and toast messages. |
| Windows shows an old Company value | Reinstall with the newest installer. |
| Uploads are slow | Set a speed limit only if throttling is desired; otherwise leave it disabled. |
| Blank window on Windows | Install the latest WebView2 Runtime. |

---

## Credits

**Developed by Navmansh sen.**

Release Uploader — publish with confidence.
