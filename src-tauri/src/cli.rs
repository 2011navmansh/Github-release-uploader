//! Detection and optional installation of the GitHub CLI (`gh`).
//!
//! Releases are uploaded through the GitHub API directly, so `gh` is only
//! provisioned for terminal use and first-run environment parity.

use std::collections::HashSet;
use std::path::PathBuf;
use std::process::{Command, Stdio};

#[cfg(windows)]
use std::os::windows::process::CommandExt;

use serde::Serialize;

#[cfg(windows)]
const CREATE_NO_WINDOW: u32 = 0x0800_0000;

const BOOTSTRAP_SCRIPT: &str = include_str!("../../scripts/bootstrap-gh.ps1");

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CliStatus {
    pub installed: bool,
    pub version: Option<String>,
    pub output: Option<String>,
}

fn configure(command: &mut Command) {
    #[cfg(windows)]
    command.creation_flags(CREATE_NO_WINDOW);
    command.stdout(Stdio::piped()).stderr(Stdio::piped());
}

fn combine(output: &std::process::Output) -> String {
    format!(
        "{}{}",
        String::from_utf8_lossy(&output.stdout),
        String::from_utf8_lossy(&output.stderr)
    )
    .trim()
    .to_string()
}

fn truncate(text: &str) -> String {
    let clean = text.replace('\n', " ").trim().to_string();
    if clean.chars().count() > 400 {
        format!("{}…", clean.chars().take(400).collect::<String>())
    } else {
        clean
    }
}

fn candidates() -> Vec<PathBuf> {
    let mut result = Vec::new();
    let mut seen = HashSet::new();

    if let Some(paths) = std::env::var_os("PATH") {
        for directory in std::env::split_paths(&paths) {
            result.push(directory.join("gh.exe"));
            result.push(directory.join("gh"));
        }
    }
    if let Ok(local) = std::env::var("LOCALAPPDATA") {
        result.push(PathBuf::from(local).join("GitHubCLI").join("gh.exe"));
    }
    if let Ok(program_files) = std::env::var("ProgramFiles") {
        result.push(PathBuf::from(program_files).join("GitHub CLI").join("gh.exe"));
    }
    if let Ok(program_files) = std::env::var("ProgramFiles(x86)") {
        result.push(PathBuf::from(program_files).join("GitHub CLI").join("gh.exe"));
    }

    result.retain(|path| path.is_file() && seen.insert(path.clone()));
    result
}

pub fn detect() -> CliStatus {
    for path in candidates() {
        let mut command = Command::new(&path);
        command.arg("--version");
        configure(&mut command);
        let version = command
            .output()
            .ok()
            .filter(|output| output.status.success())
            .and_then(|output| {
                String::from_utf8_lossy(&output.stdout)
                    .lines()
                    .next()
                    .map(|line| line.trim().to_string())
            });
        return CliStatus {
            installed: true,
            version,
            output: None,
        };
    }
    CliStatus {
        installed: false,
        version: None,
        output: Some("gh was not found on this PC".into()),
    }
}

/// Runs the same PowerShell bootstrap used by the NSIS installer hook.
pub fn install() -> Result<CliStatus, String> {
    let script_path = std::env::temp_dir().join(format!(
        "release-uploader-gh-bootstrap-{}.ps1",
        uuid::Uuid::new_v4()
    ));
    std::fs::write(&script_path, BOOTSTRAP_SCRIPT).map_err(|error| error.to_string())?;

    let mut command = Command::new("powershell.exe");
    command
        .args(["-NoProfile", "-ExecutionPolicy", "Bypass", "-File"])
        .arg(&script_path);
    configure(&mut command);
    let output = command.output().map_err(|error| error.to_string())?;
    let _ = std::fs::remove_file(&script_path);
    let log = truncate(&combine(&output));
    let status = detect();

    if !status.installed {
        return Err(format!("{log} Details: %TEMP%\\release-uploader-gh-bootstrap.log"));
    }
    Ok(CliStatus {
        installed: status.installed,
        version: status.version,
        output: Some(log),
    })
}

#[cfg(test)]
mod tests {
    #[test]
    fn detection_smoke() {
        let status = super::detect();
        println!(
            "installed={} version={:?} candidates={}",
            status.installed,
            status.version,
            super::candidates().len()
        );
    }
}
