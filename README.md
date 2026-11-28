# Release Uploader

A fast, glass-styled **Windows desktop app for publishing files to GitHub Releases**. Built with Tauri 2, React, TypeScript and Rust. It handles authentication, release creation, asset uploads with live progress, checksum files, link copying, and upload history without leaving the desktop.

**Publisher / credit:** Navmansh sen

---

## Table of contents

- [Features](#features)
- [Tech stack](#tech-stack)
- [Requirements](#requirements)
- [Install / run](#install--run)
- [Build the desktop app](#build-the-desktop-app)
- [First run and sign in](#first-run-and-sign-in)
- [Using the app](#using-the-app)
- [Configuration](#configuration)
- [Where data is stored](#where-data-is-stored)
- [Project structure](#project-structure)
- [Tauri commands](#tauri-commands)
- [Permissions](#permissions)
- [Troubleshooting](#troubleshooting)

---

## Features

### Upload workflow
- Drag and drop files onto the home screen, or click the drop zone to browse.
- Configure **target repository**, **release tag**, **release title**, **branch** and **release mode** (`Latest`, `Draft`, `Pre-release`).
- A review overlay appears when files are added: confirm tag/title, view all queued files, and generate random tag/title values.
- Creates the release automatically if the tag does not exist, or updates it if it does.
- Live per-upload progress, transfer speed, ETA, pause/resume, retry, cancel and clear.
- Optional speed limit (KB/s per upload).
- **Overwrite Assets** replaces same-name files.
- **SHA-256 Checksum** generates and uploads `.sha256` sidecar files.
- **Auto-Copy Link** copies the direct CDN download URL when an upload completes.
- **Auto-Publish** controls whether the release is published immediately or kept as a draft.

### GitHub management
- Pin repositories and switch between them from the bottom switcher.
- Create, edit and delete releases.
- Browse release assets and search for files across all repositories and releases.
- Copy **direct download links** and **tag links** from search results and transfer logs.
- Open release pages in the browser from the upload deck.
- View GitHub REST API rate-limit status.

### Extras
- Upload telemetry chart showing activity over the last six days.
- Persistent transfer history with statuses: queued, uploading, completed, canceled, paused, failed.
- Multiple saved accounts with one-click switching.
- Dark and light glass themes.
- Desktop chrome: frameless transparent window, custom title bar, system tray-friendly settings (run at startup, minimize/close to tray flags).

---

## Tech stack

| Layer | Technology |
| --- | --- |
| Desktop shell | Tauri 2 (Rust) |
| Frontend | React 18, TypeScript, Vite 6 |
| Styling | Tailwind CSS 3, custom glass design system |
| State | Zustand 5 |
| Icons | lucide-react |
| HTTP / GitHub API | `reqwest` (Rust, async Tokio) |
| Local persistence | JSON files via Rust (`serde_json`) |
| Plugin APIs | dialog, opener, clipboard-manager |

---

## Requirements

- **Node.js** 18+ (20+ recommended) and npm
- **Rust** 1.77.2+ with the MSVC toolchain on Windows
- **Tauri 2** system prerequisites for your platform:
  - Windows: Microsoft Visual Studio C++ Build Tools and **WebView2 Runtime**
  - See the official [Tauri prerequisites guide](https://v2.tauri.app/start/prerequisites/) for other platforms
- A GitHub account and either a **Personal Access Token with `repo` scope** or an OAuth client ID for device-code login

---

## Install / run

```bash
# Install JavaScript dependencies
npm install

# Start the Vite dev server only (http://localhost:1420)
npm run dev

# Start the full Tauri desktop app in development mode
npm run tauri dev
```

Useful scripts from `package.json`:

| Command | Description |
| --- | --- |
| `npm run dev` | Vite dev server |
| `npm run build` | TypeScript project build + production Vite build into `dist/` |
| `npm run typecheck` | TypeScript check only |
| `npm run tauri dev` | Desktop app in development mode |
| `npm run tauri build` | Full production desktop build and installers |

---

## Build the desktop app

```bash
npm run tauri build
```

This runs the frontend build, compiles the Rust binary in release mode, and produces:

```text
src-tauri/target/release/github-release-uploader.exe
src-tauri/target/release/bundle/nsis/Release Uploader_2.0.0_x64-setup.exe
src-tauri/target/release/bundle/msi/Release Uploader_2.0.0_x64_en-US.msi
```

The `publisher` is `Navmansh sen`, which is written into the Windows installer metadata and registry keys (`Software\Navmansh sen\Release Uploader`).

> **Note:** If the app is already installed, run the new installer to update the Company/Publisher shown in Windows Settings. An existing installation keeps its old metadata until reinstalled.

---

## First run and sign in

On launch you are asked to authenticate. Two methods are supported:

1. **Personal access token** — create a token with the `repo` scope and paste it into the *Token* tab.
2. **Device code (OAuth)** — supply a GitHub OAuth client ID (see [Configuration](#configuration)); the app opens GitHub in your browser, shows a device code, and polls until you approve it.

Successful sign-ins are saved locally. Use **Settings → Accounts** to switch between saved logins or remove them. The token is masked in the UI.

---

## Using the app

### Home / Uploader Workspace
1. Sign in and pick a repository from the **Repositories** switcher at the bottom (add one in **Repos & Auth** if needed).
2. Set the **release tag**, **release title**, **branch** and **release mode**. Defaults use the current UTC date/time and `Release YYYY-MM-DD`.
3. Toggle the quick options you want:
   - **Auto-Publish** — publish now vs. draft
   - **Overwrite Assets** — replace files with the same name
   - **SHA-256 Checksum** — generate hash files
   - **Auto-Copy Link** — copy the direct download URL after upload
4. Drop files on the dashed drop zone or click it to browse. A *Prepare upload* overlay lets you confirm tag/title before starting.
5. Use **Start**, **Pause**, **Retry** and **Clear** in the Live Session panel to control the queue. Progress, speed and ETA are shown per file.

### Releases Manager
- Create, edit and delete releases for the selected repository.
- Search assets across repositories and releases; copy direct links or tag links from each result.

### Transfer Logs
- View saved upload records, their status, size, repository/tag and completion time.
- Copy the direct link or the tag link for any completed transfer.
- Clear individual history entries or all history.

### Settings
- Switch between dark and light appearance.
- Configure run-at-startup and per-upload speed limit.
- View the masked current token, switch/remove saved accounts, and sign out.

---

## Configuration

### OAuth client ID
Resolution order (highest priority first):

1. Environment variable `GITHUB_OAUTH_CLIENT_ID`
2. An `oauth.json` file next to the executable, e.g.:

   ```json
   { "ClientId": "YOUR_OAUTH_CLIENT_ID" }
   ```

   Copy `src-tauri/oauth.example.json` as a starting point.
3. A built-in fallback client ID compiled into the Rust code

The client ID can also be entered in the login screen and saved via `set_client_id`, which writes `oauth.json` beside the executable.

### Bundle metadata
- `src-tauri/tauri.conf.json` — product name, version, identifier, window settings and publisher.
- `src-tauri/Cargo.toml` — crate version and author.

---

## Where data is stored

Local state lives in the Tauri app data directory (`app_data_dir`):

| File | Contents |
| --- | --- |
| `accounts.json` | Saved GitHub accounts (method, login, token, added date) |
| `settings.json` | Startup, tray, speed-limit preferences |
| `uploads.json` | Transfer history entries |
| `oauth.json` | Saved OAuth client ID (stored next to the executable) |

Frontend-only preferences (theme, pinned repositories, quick toggles) are kept in `localStorage`.

---

## Project structure

```text
.
├── src/                         React + TypeScript frontend
│   ├── App.tsx                  Root shell, view routing, drag overlay
│   ├── store.ts                 Zustand store and all frontend logic
│   ├── types.ts                 Shared TypeScript types
│   ├── lib/
│   │   ├── api.ts               Typed wrappers over Tauri invoke commands
│   │   └── format.ts            Formatting + link helpers
│   └── components/              UI: Dock, HeroCard, UploadDeck, Telemetry*,
│                                ReleasesManager, TransferLogs, SettingsView,
│                                SetupOverlay, LoginScreen, etc.
├── src-tauri/                   Rust/Tauri backend
│   ├── src/
│   │   ├── main.rs / lib.rs     App entry point and builder
│   │   ├── commands.rs          Tauri commands, upload engine, progress channel
│   │   ├── github.rs            GitHub REST API client
│   │   ├── models.rs            Serde models
│   │   └── persistence.rs       JSON file storage and client ID resolution
│   ├── capabilities/default.json  Window permissions
│   ├── tauri.conf.json          Bundle/window configuration
│   └── oauth.example.json       Example OAuth client ID file
├── index.html, vite.config.ts, tailwind.config.js, postcss.config.js
└── package.json
```

---

## Tauri commands

The Rust backend exposes these commands to the frontend (see `src-tauri/src/lib.rs`):

- **Auth / accounts:** `login_with_token`, `start_device_login`, `cancel_sign_in`, `get_accounts`, `add_account`, `remove_account`
- **Repositories / releases:** `list_repositories`, `add_repository`, `list_releases`, `ensure_release`, `update_release`, `delete_release`, `delete_asset`, `search_files`
- **Uploads:** `upload_asset`, `cancel_upload`, `generate_checksum`, `file_info`
- **Settings / history:** `get_settings`, `save_settings`, `get_history`, `record_history`, `remove_history`, `clear_history`, `get_rate_limit`, `get_client_id`, `set_client_id`

Upload progress is streamed from Rust to React through a Tauri `Channel<UploadProgressPayload>`; frontend state is throttled to one update per animation frame.

---

## Permissions

`src-tauri/capabilities/default.json` grants the main window only what it needs:

- Core defaults, events, and window controls (minimize, maximize, close, drag)
- `dialog:allow-open` for the file picker
- `opener:allow-open-url` for release links
- `clipboard-manager:allow-write-text` for copying links

---

## Troubleshooting

- **"Device login needs an OAuth client ID"** — set `GITHUB_OAUTH_CLIENT_ID`, add `oauth.json` beside the executable, or paste a client ID into the login screen.
- **GitHub API errors / rate limits** — check the rate-limit card on the home screen and the toast messages; the app reports API failures in the UI.
- **Windows shows the old Company value** — uninstall or run the newest installer; installed application metadata is written at install time.
- **Uploads are slow** — configure a speed limit in Settings only if you want throttling; otherwise leave it disabled. Large files are streamed directly from disk.
- **Blank window on Windows** — install the latest WebView2 Runtime.

---

Built and published by **Navmansh sen**.
