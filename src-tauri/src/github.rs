use std::{
    sync::{
        atomic::{AtomicBool, AtomicI64, Ordering},
        Arc,
    },
    time::{Duration, Instant},
};

use reqwest::{header, Client};
use serde::de::DeserializeOwned;
use serde_json::{json, Value};
use tauri::ipc::Channel;
use tokio::io::AsyncReadExt;

use crate::models::{
    AuthSession, DeviceCodeResponse, FileSearchResult, GitHubRelease, GitHubRepository,
    GitHubUser, RateLimit, TokenResponse, UploadProgress,
};

const CHUNK_SIZE: usize = 64 * 1024;
const PROGRESS_INTERVAL: f64 = 0.05;

// ---------------------------------------------------------------------------
// Low level helpers
// ---------------------------------------------------------------------------

pub fn escape(value: &str) -> String {
    let mut out = String::with_capacity(value.len());
    for byte in value.bytes() {
        match byte {
            b'A'..=b'Z' | b'a'..=b'z' | b'0'..=b'9' | b'-' | b'_' | b'.' | b'~' => {
                out.push(byte as char)
            }
            _ => out.push_str(&format!("%{:02X}", byte)),
        }
    }
    out
}

fn base_client(token: &str) -> Result<Client, String> {
    let mut headers = header::HeaderMap::new();
    headers.insert(
        header::USER_AGENT,
        header::HeaderValue::from_static("ReleaseUploader/2.0"),
    );
    headers.insert(
        header::ACCEPT,
        header::HeaderValue::from_static("application/vnd.github+json"),
    );
    headers.insert(
        "X-GitHub-Api-Version",
        header::HeaderValue::from_static("2022-11-28"),
    );
    headers.insert(
        header::AUTHORIZATION,
        header::HeaderValue::from_str(&format!("Bearer {}", token))
            .map_err(|e| e.to_string())?,
    );
    Client::builder()
        .default_headers(headers)
        .build()
        .map_err(|e| e.to_string())
}

fn form_client() -> Result<Client, String> {
    let mut headers = header::HeaderMap::new();
    headers.insert(
        header::ACCEPT,
        header::HeaderValue::from_static("application/json"),
    );
    headers.insert(
        header::USER_AGENT,
        header::HeaderValue::from_static("ReleaseUploader/2.0"),
    );
    Client::builder()
        .default_headers(headers)
        .build()
        .map_err(|e| e.to_string())
}

async fn ensure(response: reqwest::Response, action: &str) -> Result<reqwest::Response, String> {
    if response.status().is_success() {
        return Ok(response);
    }
    let status = response.status();
    let body = response.text().await.unwrap_or_default();
    let message = serde_json::from_str::<Value>(&body)
        .ok()
        .and_then(|v| {
            v.get("message")
                .and_then(|m| m.as_str())
                .map(str::to_string)
        })
        .unwrap_or(body);
    Err(format!("{} failed ({}): {}", action, status, message))
}

async fn get_json<T: DeserializeOwned>(
    client: &Client,
    url: &str,
    action: &str,
) -> Result<T, String> {
    let response = client.get(url).send().await.map_err(|e| e.to_string())?;
    let response = ensure(response, action).await?;
    response.json::<T>().await.map_err(|e| e.to_string())
}

pub fn format_size(bytes: f64) -> String {
    const UNITS: [&str; 5] = ["B", "KB", "MB", "GB", "TB"];
    let mut value = bytes;
    let mut unit = 0;
    while value >= 1024.0 && unit < UNITS.len() - 1 {
        value /= 1024.0;
        unit += 1;
    }
    let formatted = if value.fract() == 0.0 {
        format!("{}", value as u64)
    } else {
        format!("{:.2}", value)
            .trim_end_matches('0')
            .trim_end_matches('.')
            .to_string()
    };
    format!("{} {}", formatted, UNITS[unit])
}

// ---------------------------------------------------------------------------
// Authentication
// ---------------------------------------------------------------------------

pub async fn get_login(token: &str) -> Result<String, String> {
    let client = base_client(token)?;
    let user: GitHubUser = get_json(&client, "https://api.github.com/user", "Sign in").await?;
    Ok(user.login)
}

pub async fn login_with_token(token: &str) -> Result<AuthSession, String> {
    let trimmed = token.trim();
    if trimmed.is_empty() {
        return Err("Enter a personal access token.".to_string());
    }
    let login = get_login(trimmed).await?;
    Ok(AuthSession {
        method: "Personal access token".to_string(),
        token: trimmed.to_string(),
        login,
    })
}

pub async fn request_device_code(
    client_id: &str,
    scope: &str,
) -> Result<DeviceCodeResponse, String> {
    let client = form_client()?;
    let response = client
        .post("https://github.com/login/device/code")
        .form(&[("client_id", client_id), ("scope", scope)])
        .send()
        .await
        .map_err(|e| e.to_string())?;
    let code: DeviceCodeResponse = response.json().await.map_err(|e| e.to_string())?;
    if let Some(error) = code.error.clone() {
        return Err(code.error_description.unwrap_or(error));
    }
    Ok(code)
}

pub async fn poll_device_token(
    client_id: &str,
    device_code: &str,
) -> Result<TokenResponse, String> {
    let client = form_client()?;
    let response = client
        .post("https://github.com/login/oauth/access_token")
        .form(&[
            ("client_id", client_id),
            ("device_code", device_code),
            ("grant_type", "urn:ietf:params:oauth:grant-type:device_code"),
        ])
        .send()
        .await
        .map_err(|e| e.to_string())?;
    response.json::<TokenResponse>().await.map_err(|e| e.to_string())
}

// ---------------------------------------------------------------------------
// Repositories and releases
// ---------------------------------------------------------------------------

pub async fn list_repositories(token: &str) -> Result<Vec<GitHubRepository>, String> {
    let client = base_client(token)?;
    get_json(
        &client,
        "https://api.github.com/user/repos?per_page=100&sort=updated",
        "Loading repositories",
    )
    .await
}

pub async fn list_releases(token: &str, repository: &str) -> Result<Vec<GitHubRelease>, String> {
    let client = base_client(token)?;
    let url = format!(
        "https://api.github.com/repos/{}/releases?per_page=100",
        repository
    );
    get_json(&client, &url, "Loading releases").await
}

/// Reuses a tag when it exists, otherwise creates the release. New releases
/// receive the selected branch and draft / pre-release / latest mode.
pub async fn ensure_release(
    token: &str,
    repository: &str,
    tag: &str,
    title: &str,
    branch: &str,
    mode: &str,
) -> Result<GitHubRelease, String> {
    let client = base_client(token)?;
    let tag_url = format!(
        "https://api.github.com/repos/{}/releases/tags/{}",
        repository,
        escape(tag)
    );
    let existing = client
        .get(&tag_url)
        .send()
        .await
        .map_err(|e| e.to_string())?;
    if existing.status().is_success() {
        return existing.json::<GitHubRelease>().await.map_err(|e| e.to_string());
    }
    if existing.status() != reqwest::StatusCode::NOT_FOUND {
        let status = existing.status();
        let body = existing.text().await.unwrap_or_default();
        return Err(format!("Looking up release failed ({}): {}", status, body));
    }

    let name = if title.trim().is_empty() {
        tag.to_string()
    } else {
        title.trim().to_string()
    };
    let mut body = json!({
        "tag_name": tag,
        "name": name,
        "draft": mode == "draft",
        "prerelease": mode == "prerelease"
    });
    if !branch.trim().is_empty() {
        body["target_commitish"] = json!(branch.trim());
    }

    let response = client
        .post(format!("https://api.github.com/repos/{}/releases", repository))
        .json(&body)
        .send()
        .await
        .map_err(|e| e.to_string())?;
    let response = ensure(response, "Creating release").await?;
    response.json::<GitHubRelease>().await.map_err(|e| e.to_string())
}

pub async fn update_release(
    token: &str,
    repository: &str,
    release_id: u64,
    new_name: &str,
) -> Result<GitHubRelease, String> {
    let client = base_client(token)?;
    let response = client
        .patch(format!(
            "https://api.github.com/repos/{}/releases/{}",
            repository,
            release_id
        ))
        .json(&json!({ "name": new_name }))
        .send()
        .await
        .map_err(|e| e.to_string())?;
    let response = ensure(response, "Updating release").await?;
    response.json::<GitHubRelease>().await.map_err(|e| e.to_string())
}

pub async fn delete_release(
    token: &str,
    repository: &str,
    release_id: u64,
) -> Result<(), String> {
    let client = base_client(token)?;
    let response = client
        .delete(format!(
            "https://api.github.com/repos/{}/releases/{}",
            repository,
            release_id
        ))
        .send()
        .await
        .map_err(|e| e.to_string())?;
    let response = ensure(response, "Deleting release").await?;
    let _ = response.text().await;
    Ok(())
}

pub async fn get_repository(token: &str, full_name: &str) -> Result<GitHubRepository, String> {
    let client = base_client(token)?;
    let url = format!("https://api.github.com/repos/{}", full_name);
    get_json(&client, &url, "Adding repository").await
}

/// Creates a public repository for the signed-in user. It is initialized with
/// a first commit so releases can be published to it right away.
pub async fn create_repository(token: &str, name: &str) -> Result<GitHubRepository, String> {
    let trimmed = name.trim();
    if trimmed.is_empty() {
        return Err("Enter a repository name.".to_string());
    }
    let client = base_client(token)?;
    let response = client
        .post("https://api.github.com/user/repos")
        .json(&json!({
            "name": trimmed,
            "private": false,
            "auto_init": true
        }))
        .send()
        .await
        .map_err(|e| e.to_string())?;
    let response = ensure(response, "Creating repository").await?;
    response
        .json::<GitHubRepository>()
        .await
        .map_err(|e| e.to_string())
}

pub async fn delete_asset(token: &str, repository: &str, asset_id: u64) -> Result<(), String> {
    let client = base_client(token)?;
    let response = client
        .delete(format!(
            "https://api.github.com/repos/{}/releases/assets/{}",
            repository, asset_id
        ))
        .send()
        .await
        .map_err(|e| e.to_string())?;
    let response = ensure(response, "Deleting existing asset").await?;
    let _ = response.text().await;
    Ok(())
}

/// Streams a SHA-256 hash and writes a `.sha256` sidecar file into a temp dir.
pub async fn generate_checksum(file_path: &str) -> Result<(String, String), String> {
    use sha2::{Digest, Sha256};
    use std::path::Path;

    let mut file = tokio::fs::File::open(file_path)
        .await
        .map_err(|e| e.to_string())?;
    let mut hasher = Sha256::new();
    let mut buffer = vec![0u8; CHUNK_SIZE];
    loop {
        let read = file.read(&mut buffer).await.map_err(|e| e.to_string())?;
        if read == 0 {
            break;
        }
        hasher.update(&buffer[..read]);
    }
    let hash = format!("{:x}", hasher.finalize());

    let file_name = Path::new(file_path)
        .file_name()
        .map(|name| name.to_string_lossy().to_string())
        .unwrap_or_else(|| "file".to_string());
    let directory = std::env::temp_dir().join("release-uploader-checksums");
    std::fs::create_dir_all(&directory).map_err(|e| e.to_string())?;
    let sidecar = directory.join(format!(
        "{}-{}.sha256",
        file_name,
        uuid::Uuid::new_v4().simple()
    ));
    std::fs::write(&sidecar, format!("{}  {}\n", hash, file_name))
        .map_err(|e| e.to_string())?;
    Ok((hash, sidecar.to_string_lossy().to_string()))
}

pub async fn search_files(token: &str, query: &str) -> Result<Vec<FileSearchResult>, String> {
    let needle = query.trim();
    if needle.is_empty() {
        return Ok(Vec::new());
    }
    let mut results = Vec::new();
    for repository in list_repositories(token).await? {
        let releases = match list_releases(token, &repository.full_name).await {
            Ok(r) => r,
            Err(_) => continue,
        };
        for release in releases {
            for asset in release.assets {
                if !asset.name.to_lowercase().contains(&needle.to_lowercase()) {
                    continue;
                }
                let tag_link = format!(
                    "https://github.com/{}/releases/tag/{}",
                    repository.full_name,
                    escape(&release.tag_name)
                );
                results.push(FileSearchResult {
                    repository: repository.full_name.clone(),
                    tag: release.tag_name.clone(),
                    file_name: asset.name,
                    size_text: format_size(asset.size as f64),
                    download_url: asset.browser_download_url,
                    tag_link,
                });
            }
        }
    }
    Ok(results)
}

pub async fn get_rate_limit(token: &str) -> Result<RateLimit, String> {
    let client = base_client(token)?;
    let value: Value = get_json(&client, "https://api.github.com/rate_limit", "Rate limit").await?;
    let core = value
        .get("resources")
        .and_then(|r| r.get("core"))
        .ok_or_else(|| "Rate limit data was missing.".to_string())?;
    Ok(RateLimit {
        remaining: core.get("remaining").and_then(Value::as_u64).unwrap_or(0),
        limit: core.get("limit").and_then(Value::as_u64).unwrap_or(0),
        reset: core.get("reset").and_then(Value::as_u64).unwrap_or(0),
    })
}

// ---------------------------------------------------------------------------
// Streaming asset upload with live telemetry and cancellation
// ---------------------------------------------------------------------------

pub async fn upload_asset(
    token: &str,
    repository: &str,
    release_id: u64,
    file_path: &str,
    file_name: &str,
    upload_id: String,
    channel: Channel<UploadProgress>,
    speed_limit: Arc<AtomicI64>,
    cancel: Arc<AtomicBool>,
) -> Result<u64, String> {
    let client = base_client(token)?;
    let url = format!(
        "https://uploads.github.com/repos/{}/releases/{}/assets?name={}",
        repository,
        release_id,
        escape(file_name)
    );

    let mut file = tokio::fs::File::open(file_path)
        .await
        .map_err(|e| format!("Could not open {}: {}", file_name, e))?;
    let total = file
        .metadata()
        .await
        .map_err(|e| e.to_string())?
        .len();

    let (tx, rx) = tokio::sync::mpsc::channel::<Result<Vec<u8>, std::io::Error>>(4);
    let progress_channel = channel.clone();
    let id_for_task = upload_id.clone();
    let reader = tokio::spawn(async move {
        let started = Instant::now();
        let mut copied: u64 = 0;
        let mut window_bytes: u64 = 0;
        let mut last_report = Instant::now();

        loop {
            if cancel.load(Ordering::Relaxed) {
                let _ = progress_channel.send(UploadProgress {
                    upload_id: id_for_task.clone(),
                    progress: copied as f64 * 100.0 / total.max(1) as f64,
                    bytes_per_second: 0.0,
                    remaining_bytes: total.saturating_sub(copied),
                    eta_seconds: 0.0,
                    cancelled: true,
                });
                return copied;
            }

            let mut buffer = vec![0u8; CHUNK_SIZE];
            let read = match file.read(&mut buffer).await {
                Ok(read) => read,
                Err(error) => {
                    let _ = tx.send(Err(error)).await;
                    return copied;
                }
            };
            if read == 0 {
                break;
            }
            buffer.truncate(read);

            let limit = speed_limit.load(Ordering::Relaxed);
            if limit > 0 {
                let expected_ms = copied as f64 * 1000.0 / limit as f64;
                let elapsed_ms = started.elapsed().as_secs_f64() * 1000.0;
                if expected_ms > elapsed_ms {
                    tokio::time::sleep(Duration::from_millis((expected_ms - elapsed_ms) as u64))
                        .await;
                }
            }

            copied += read as u64;
            window_bytes += read as u64;
            if tx.send(Ok(buffer)).await.is_err() {
                return copied;
            }

            let now = Instant::now();
            let seconds = now.duration_since(last_report).as_secs_f64();
            if seconds >= PROGRESS_INTERVAL || copied >= total {
                let bytes_per_second = if seconds > 0.0 {
                    window_bytes as f64 / seconds
                } else {
                    0.0
                };
                let remaining = total.saturating_sub(copied);
                let _ = progress_channel.send(UploadProgress {
                    upload_id: id_for_task.clone(),
                    progress: copied as f64 * 100.0 / total.max(1) as f64,
                    bytes_per_second,
                    remaining_bytes: remaining,
                    eta_seconds: if bytes_per_second > 0.0 {
                        remaining as f64 / bytes_per_second
                    } else {
                        0.0
                    },
                    cancelled: false,
                });
                last_report = now;
                window_bytes = 0;
            }
        }

        let _ = progress_channel.send(UploadProgress {
            upload_id: id_for_task,
            progress: 100.0,
            bytes_per_second: 0.0,
            remaining_bytes: 0,
            eta_seconds: 0.0,
            cancelled: false,
        });
        copied
    });

    let stream = futures_util::stream::unfold(rx, |mut receiver| async move {
        receiver.recv().await.map(|item| (item, receiver))
    });
    let body = reqwest::Body::wrap_stream(stream);

    let response = client
        .post(url)
        .header(header::CONTENT_TYPE, "application/octet-stream")
        // GitHub's asset endpoint rejects chunked bodies with
        // "400 Bad Request: Bad Content-Length".
        .header(header::CONTENT_LENGTH, total)
        .body(body)
        .send()
        .await
        .map_err(|e| e.to_string())?;
    let response = ensure(response, "Asset upload").await?;
    let _ = response.text().await;

    Ok(reader.await.unwrap_or(0))
}
