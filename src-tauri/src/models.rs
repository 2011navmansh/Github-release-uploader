use serde::{Deserialize, Serialize};

// ---------------------------------------------------------------------------
// Local data. Field names intentionally match the original C# JSON files so
// accounts.json, settings.json and uploads.json keep their original shape.
// ---------------------------------------------------------------------------

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SavedAccount {
    #[serde(rename = "Method")]
    pub method: String,
    #[serde(rename = "Login")]
    pub login: String,
    #[serde(rename = "Token")]
    pub token: String,
    #[serde(rename = "AddedAt")]
    pub added_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AppSettings {
    #[serde(rename = "RunAtStartup")]
    pub run_at_startup: bool,
    #[serde(rename = "MinimizeToTray")]
    pub minimize_to_tray: bool,
    #[serde(rename = "CloseToTray")]
    pub close_to_tray: bool,
    #[serde(rename = "SpeedLimitEnabled")]
    pub speed_limit_enabled: bool,
    #[serde(rename = "SpeedLimitKBps")]
    pub speed_limit_kb_ps: f64,
}

impl Default for AppSettings {
    fn default() -> Self {
        Self {
            run_at_startup: false,
            minimize_to_tray: false,
            close_to_tray: false,
            speed_limit_enabled: false,
            speed_limit_kb_ps: 1024.0,
        }
    }
}

impl AppSettings {
    /// Bytes per second, or 0 when the limiter is off.
    pub fn effective_speed_limit(&self) -> i64 {
        if self.speed_limit_enabled && self.speed_limit_kb_ps > 0.0 {
            (self.speed_limit_kb_ps * 1024.0) as i64
        } else {
            0
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct UploadHistoryEntry {
    #[serde(rename = "FilePath")]
    pub file_path: String,
    #[serde(rename = "FileName")]
    pub file_name: String,
    #[serde(rename = "TagName")]
    pub tag_name: String,
    #[serde(rename = "ReleaseTitle")]
    pub release_title: String,
    #[serde(rename = "Repository")]
    pub repository: String,
    #[serde(rename = "FileSizeBytes")]
    pub file_size_bytes: u64,
    #[serde(rename = "Progress")]
    pub progress: f64,
    #[serde(rename = "Status")]
    pub status: i32,
    #[serde(rename = "ErrorMessage")]
    pub error_message: String,
    #[serde(rename = "FinishedAt")]
    pub finished_at: String,
}

// ---------------------------------------------------------------------------
// GitHub DTOs
// ---------------------------------------------------------------------------

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct GitHubUser {
    pub login: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct GitHubRepository {
    #[serde(rename = "full_name")]
    pub full_name: String,
    pub name: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct GitHubAsset {
    pub id: u64,
    pub name: String,
    pub size: u64,
    #[serde(rename = "browser_download_url")]
    pub browser_download_url: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct GitHubRelease {
    pub id: u64,
    #[serde(rename = "tag_name")]
    pub tag_name: String,
    pub name: String,
    #[serde(default)]
    pub assets: Vec<GitHubAsset>,
    #[serde(default)]
    pub draft: bool,
    #[serde(default)]
    pub prerelease: bool,
    #[serde(rename = "target_commitish", default)]
    pub target_commitish: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TokenResponse {
    #[serde(rename = "access_token")]
    pub access_token: Option<String>,
    pub error: Option<String>,
    #[serde(rename = "error_description")]
    pub error_description: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DeviceCodeResponse {
    #[serde(rename = "device_code")]
    pub device_code: String,
    #[serde(rename = "user_code")]
    pub user_code: String,
    #[serde(rename = "verification_uri")]
    pub verification_uri: String,
    #[serde(rename = "expires_in")]
    pub expires_in: u64,
    #[serde(default = "default_interval")]
    pub interval: u64,
    pub error: Option<String>,
    #[serde(rename = "error_description")]
    pub error_description: Option<String>,
}

fn default_interval() -> u64 {
    5
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RateLimit {
    pub remaining: u64,
    pub limit: u64,
    pub reset: u64,
}

#[derive(Debug, Clone, Serialize)]
pub struct AuthSession {
    pub method: String,
    pub token: String,
    pub login: String,
}

#[derive(Debug, Clone, Serialize)]
pub struct FileSearchResult {
    pub repository: String,
    pub tag: String,
    #[serde(rename = "fileName")]
    pub file_name: String,
    #[serde(rename = "sizeText")]
    pub size_text: String,
    #[serde(rename = "downloadUrl")]
    pub download_url: String,
    #[serde(rename = "tagLink")]
    pub tag_link: String,
}

// ---------------------------------------------------------------------------
// Streaming upload telemetry
// ---------------------------------------------------------------------------

#[derive(Debug, Clone, Serialize)]
pub struct UploadProgress {
    #[serde(rename = "uploadId")]
    pub upload_id: String,
    pub progress: f64,
    #[serde(rename = "bytesPerSecond")]
    pub bytes_per_second: f64,
    #[serde(rename = "remainingBytes")]
    pub remaining_bytes: u64,
    #[serde(rename = "etaSeconds")]
    pub eta_seconds: f64,
    #[serde(default)]
    pub cancelled: bool,
}
