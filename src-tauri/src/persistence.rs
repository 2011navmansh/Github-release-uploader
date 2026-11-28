use std::path::PathBuf;

use serde::{de::DeserializeOwned, Serialize};
use tauri::{AppHandle, Manager};

use crate::models::{AppSettings, SavedAccount, UploadHistoryEntry};

const BUILTIN_CLIENT_ID: &str = "178c6fc778ccc68e1d6a";

fn data_dir(app: &AppHandle) -> PathBuf {
    let dir = app
        .path()
        .app_data_dir()
        .unwrap_or_else(|_| std::env::temp_dir().join("GithubReleaseUploader"));
    let _ = std::fs::create_dir_all(&dir);
    dir
}

fn load_json<T: DeserializeOwned>(app: &AppHandle, file_name: &str) -> Option<T> {
    let path = data_dir(app).join(file_name);
    let text = std::fs::read_to_string(path).ok()?;
    serde_json::from_str(&text).ok()
}

fn save_json<T: Serialize + ?Sized>(app: &AppHandle, file_name: &str, value: &T) {
    let path = data_dir(app).join(file_name);
    if let Ok(text) = serde_json::to_string_pretty(value) {
        let _ = std::fs::write(path, text);
    }
}

pub fn load_accounts(app: &AppHandle) -> Vec<SavedAccount> {
    load_json(app, "accounts.json").unwrap_or_default()
}

pub fn save_accounts(app: &AppHandle, accounts: &[SavedAccount]) {
    save_json(app, "accounts.json", accounts);
}

pub fn load_settings(app: &AppHandle) -> AppSettings {
    load_json(app, "settings.json").unwrap_or_default()
}

pub fn save_settings(app: &AppHandle, settings: &AppSettings) {
    save_json(app, "settings.json", settings);
}

pub fn load_history(app: &AppHandle) -> Vec<UploadHistoryEntry> {
    load_json(app, "uploads.json").unwrap_or_default()
}

pub fn save_history(app: &AppHandle, entries: &[UploadHistoryEntry]) {
    save_json(app, "uploads.json", entries);
}

/// Executable directory, matching the original `AppContext.BaseDirectory`.
fn exe_dir() -> PathBuf {
    std::env::current_exe()
        .ok()
        .and_then(|p| p.parent().map(|p| p.to_path_buf()))
        .unwrap_or_else(std::env::temp_dir)
}

pub fn load_client_id() -> String {
    if let Ok(from_env) = std::env::var("GITHUB_OAUTH_CLIENT_ID") {
        if !from_env.trim().is_empty() {
            return from_env.trim().to_string();
        }
    }

    let path = exe_dir().join("oauth.json");
    if let Ok(text) = std::fs::read_to_string(path) {
        if let Ok(value) = serde_json::from_str::<serde_json::Value>(&text) {
            if let Some(id) = value.get("ClientId").and_then(|v| v.as_str()) {
                if !id.trim().is_empty() {
                    return id.trim().to_string();
                }
            }
        }
    }

    BUILTIN_CLIENT_ID.to_string()
}

pub fn save_client_id(client_id: &str) -> String {
    let trimmed = client_id.trim().to_string();
    let body = serde_json::json!({ "ClientId": trimmed }).to_string();
    let _ = std::fs::write(exe_dir().join("oauth.json"), body);
    trimmed
}
