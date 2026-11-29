use std::{
    collections::HashMap,
    sync::{
        atomic::{AtomicBool, AtomicI64, Ordering},
        Arc, Mutex,
    },
    time::{Duration, Instant},
};

use tauri::{ipc::Channel, AppHandle, Emitter, State};

use crate::{
    cli,
    github,
    models::{
        AppSettings, AuthSession, FileSearchResult, GitHubRelease, RateLimit, SavedAccount,
        UploadHistoryEntry, UploadProgress,
    },
    persistence,
};

pub struct AppState {
    pub speed_limit_bps: Arc<AtomicI64>,
    pub upload_cancellations: Mutex<HashMap<String, Arc<AtomicBool>>>,
    pub sign_in_cancel: Mutex<Option<Arc<AtomicBool>>>,
}

impl AppState {
    pub fn new() -> Self {
        Self {
            speed_limit_bps: Arc::new(AtomicI64::new(0)),
            upload_cancellations: Mutex::new(HashMap::new()),
            sign_in_cancel: Mutex::new(None),
        }
    }
}

fn open_browser(url: &str) -> Result<(), String> {
    #[cfg(target_os = "windows")]
    {
        use std::os::windows::process::CommandExt;
        const CREATE_NO_WINDOW: u32 = 0x0800_0000;
        std::process::Command::new("cmd")
            .args(["/C", "start", "", url])
            .creation_flags(CREATE_NO_WINDOW)
            .spawn()
            .map_err(|e| e.to_string())?;
    }
    #[cfg(target_os = "macos")]
    {
        std::process::Command::new("open")
            .arg(url)
            .spawn()
            .map_err(|e| e.to_string())?;
    }
    #[cfg(not(any(target_os = "windows", target_os = "macos")))]
    {
        std::process::Command::new("xdg-open")
            .arg(url)
            .spawn()
            .map_err(|e| e.to_string())?;
    }
    Ok(())
}

// ---------------------------------------------------------------------------
// Environment commands
// ---------------------------------------------------------------------------

#[tauri::command]
pub fn check_gh_cli() -> cli::CliStatus {
    cli::detect()
}

#[tauri::command]
pub fn install_gh_cli() -> Result<cli::CliStatus, String> {
    cli::install()
}

// ---------------------------------------------------------------------------
// Authentication commands
// ---------------------------------------------------------------------------

#[tauri::command]
pub async fn login_with_token(token: String) -> Result<AuthSession, String> {
    github::login_with_token(&token).await
}

#[tauri::command]
pub async fn start_device_login(
    app: AppHandle,
    state: State<'_, AppState>,
    client_id: String,
) -> Result<AuthSession, String> {
    if client_id.trim().is_empty() || client_id.trim().starts_with("YOUR_") {
        return Err("Device login needs an OAuth client ID.".to_string());
    }

    let cancel = Arc::new(AtomicBool::new(false));
    {
        *state
            .sign_in_cancel
            .lock()
            .map_err(|e| e.to_string())? = Some(cancel.clone());
    }

    let result = device_login_flow(&app, &client_id, cancel.clone()).await;
    *state
        .sign_in_cancel
        .lock()
        .map_err(|e| e.to_string())? = None;
    result
}

async fn device_login_flow(
    app: &AppHandle,
    client_id: &str,
    cancel: Arc<AtomicBool>,
) -> Result<AuthSession, String> {
    let device = github::request_device_code(client_id, "repo").await?;
    app.emit("device-code", &device)
        .map_err(|e| e.to_string())?;
    open_browser(&device.verification_uri)?;

    let deadline = Instant::now() + Duration::from_secs(device.expires_in.max(1));
    let interval = device.interval.max(5);

    while Instant::now() < deadline {
        let mut waited = 0u64;
        while waited < interval * 1000 {
            if cancel.load(Ordering::Relaxed) {
                return Err("cancelled".to_string());
            }
            tokio::time::sleep(Duration::from_millis(250)).await;
            waited += 250;
        }

        let result = github::poll_device_token(client_id, &device.device_code).await?;
        if let Some(token) = result.access_token.filter(|t| !t.is_empty()) {
            let login = github::get_login(&token).await?;
            return Ok(AuthSession {
                method: "GitHub (code)".to_string(),
                token,
                login,
            });
        }
        match result.error.as_deref() {
            Some("expired_token") => return Err("The device code expired. Try again.".to_string()),
            Some("access_denied") => {
                return Err("Authorization was denied. Return to the app and try again.".to_string())
            }
            _ => {}
        }
    }

    Err("Device login timed out. Try again.".to_string())
}

#[tauri::command]
pub fn cancel_sign_in(state: State<'_, AppState>) -> Result<(), String> {
    if let Some(cancel) = state.sign_in_cancel.lock().map_err(|e| e.to_string())?.as_ref() {
        cancel.store(true, Ordering::Relaxed);
    }
    Ok(())
}

// ---------------------------------------------------------------------------
// GitHub data commands
// ---------------------------------------------------------------------------

#[tauri::command]
pub async fn list_repositories(token: String) -> Result<Vec<crate::models::GitHubRepository>, String> {
    github::list_repositories(&token).await
}

#[tauri::command]
pub async fn list_releases(token: String, repository: String) -> Result<Vec<GitHubRelease>, String> {
    github::list_releases(&token, &repository).await
}

#[allow(clippy::too_many_arguments)]
#[tauri::command]
pub async fn ensure_release(
    token: String,
    repository: String,
    tag: String,
    title: String,
    branch: String,
    mode: String,
) -> Result<GitHubRelease, String> {
    github::ensure_release(&token, &repository, &tag, &title, &branch, &mode).await
}

#[tauri::command]
pub async fn update_release(
    token: String,
    repository: String,
    release_id: u64,
    name: String,
) -> Result<GitHubRelease, String> {
    github::update_release(&token, &repository, release_id, &name).await
}

#[tauri::command]
pub async fn delete_release(
    token: String,
    repository: String,
    release_id: u64,
) -> Result<(), String> {
    github::delete_release(&token, &repository, release_id).await
}

#[tauri::command]
pub async fn add_repository(
    token: String,
    full_name: String,
) -> Result<crate::models::GitHubRepository, String> {
    github::get_repository(&token, &full_name.trim()).await
}

#[tauri::command]
pub async fn create_repository(
    token: String,
    name: String,
) -> Result<crate::models::GitHubRepository, String> {
    github::create_repository(&token, &name).await
}

#[tauri::command]
pub async fn delete_asset(
    token: String,
    repository: String,
    asset_id: u64,
) -> Result<(), String> {
    github::delete_asset(&token, &repository, asset_id).await
}

#[tauri::command]
pub async fn generate_checksum(file_path: String) -> Result<(String, String), String> {
    github::generate_checksum(&file_path).await
}

#[tauri::command]
pub async fn search_files(token: String, query: String) -> Result<Vec<FileSearchResult>, String> {
    github::search_files(&token, &query).await
}

#[tauri::command]
pub async fn get_rate_limit(token: String) -> Result<RateLimit, String> {
    github::get_rate_limit(&token).await
}

#[allow(clippy::too_many_arguments)]
#[tauri::command]
pub async fn upload_asset(
    state: State<'_, AppState>,
    upload_id: String,
    token: String,
    repository: String,
    release_id: u64,
    file_path: String,
    file_name: String,
    channel: Channel<UploadProgress>,
) -> Result<u64, String> {
    let cancel = Arc::new(AtomicBool::new(false));
    {
        state
            .upload_cancellations
            .lock()
            .map_err(|e| e.to_string())?
            .insert(upload_id.clone(), cancel.clone());
    }

    let speed_limit = state.speed_limit_bps.clone();
    let result = github::upload_asset(
        &token,
        &repository,
        release_id,
        &file_path,
        &file_name,
        upload_id.clone(),
        channel,
        speed_limit,
        cancel,
    )
    .await;

    state
        .upload_cancellations
        .lock()
        .map_err(|e| e.to_string())?
        .remove(&upload_id);
    result
}

#[tauri::command]
pub fn cancel_upload(state: State<'_, AppState>, upload_id: String) -> Result<(), String> {
    if let Some(cancel) = state
        .upload_cancellations
        .lock()
        .map_err(|e| e.to_string())?
        .get(&upload_id)
    {
        cancel.store(true, Ordering::Relaxed);
    }
    Ok(())
}

// ---------------------------------------------------------------------------
// Settings, accounts, history
// ---------------------------------------------------------------------------

#[tauri::command]
pub fn get_settings(app: AppHandle) -> Result<AppSettings, String> {
    Ok(persistence::load_settings(&app))
}

#[tauri::command]
pub fn save_settings(
    app: AppHandle,
    state: State<'_, AppState>,
    settings: AppSettings,
) -> Result<(), String> {
    persistence::save_settings(&app, &settings);
    state
        .speed_limit_bps
        .store(settings.effective_speed_limit(), Ordering::Relaxed);
    set_startup(settings.run_at_startup);
    Ok(())
}

fn set_startup(enabled: bool) {
    #[cfg(target_os = "windows")]
    {
        if let Ok(key) = winreg::RegKey::predef(winreg::enums::HKEY_CURRENT_USER)
            .open_subkey_with_flags(
                r"Software\Microsoft\Windows\CurrentVersion\Run",
                winreg::enums::KEY_WRITE,
            )
        {
            if enabled {
                if let Ok(path) = std::env::current_exe() {
                    let _ = key.set_value("GithubReleaseUploader", &path.to_string_lossy().to_string());
                }
            } else {
                let _ = key.delete_value("GithubReleaseUploader");
            }
        }
    }
    #[cfg(not(target_os = "windows"))]
    let _ = enabled;
}

#[tauri::command]
pub fn get_accounts(app: AppHandle) -> Result<Vec<SavedAccount>, String> {
    Ok(persistence::load_accounts(&app))
}

#[tauri::command]
pub fn add_account(
    app: AppHandle,
    method: String,
    login: String,
    token: String,
) -> Result<Vec<SavedAccount>, String> {
    let mut accounts = persistence::load_accounts(&app);
    if !accounts.iter().any(|account| account.token == token) {
        accounts.push(SavedAccount {
            method,
            login,
            token,
            added_at: chrono::Utc::now().to_rfc3339(),
        });
        persistence::save_accounts(&app, &accounts);
    }
    Ok(accounts)
}

#[tauri::command]
pub fn remove_account(app: AppHandle, token: String) -> Result<Vec<SavedAccount>, String> {
    let mut accounts = persistence::load_accounts(&app);
    accounts.retain(|account| account.token != token);
    persistence::save_accounts(&app, &accounts);
    Ok(accounts)
}

#[tauri::command]
pub fn get_history(app: AppHandle) -> Result<Vec<UploadHistoryEntry>, String> {
    Ok(persistence::load_history(&app))
}

#[tauri::command]
pub fn record_history(app: AppHandle, entry: UploadHistoryEntry) -> Result<Vec<UploadHistoryEntry>, String> {
    let mut entries = persistence::load_history(&app);
    entries.insert(0, entry);
    entries.truncate(200);
    persistence::save_history(&app, &entries);
    Ok(entries)
}

#[tauri::command]
pub fn remove_history(
    app: AppHandle,
    file_path: String,
    tag_name: String,
    release_title: String,
) -> Result<Vec<UploadHistoryEntry>, String> {
    let mut entries = persistence::load_history(&app);
    entries.retain(|entry| {
        !(entry.file_path == file_path
            && entry.tag_name == tag_name
            && entry.release_title == release_title)
    });
    persistence::save_history(&app, &entries);
    Ok(entries)
}

#[tauri::command]
pub fn clear_history(app: AppHandle) -> Result<Vec<UploadHistoryEntry>, String> {
    persistence::save_history(&app, &[]);
    Ok(Vec::new())
}

#[tauri::command]
pub async fn file_info(path: String) -> Result<(String, u64), String> {
    use std::path::Path;
    let metadata = tokio::fs::metadata(&path).await.map_err(|e| e.to_string())?;
    let name = Path::new(&path)
        .file_name()
        .map(|n| n.to_string_lossy().to_string())
        .unwrap_or_else(|| path.clone());
    Ok((name, metadata.len()))
}

#[tauri::command]
pub fn get_client_id() -> Result<String, String> {
    Ok(persistence::load_client_id())
}

#[tauri::command]
pub fn set_client_id(client_id: String) -> Result<String, String> {
    Ok(persistence::save_client_id(&client_id))
}
