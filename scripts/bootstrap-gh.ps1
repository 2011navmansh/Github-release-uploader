<#
.SYNOPSIS
  Detects the GitHub CLI (gh) and installs it for this user when missing.
  Shared by the NSIS installer hook and the application's in-app fallback.
#>
$ErrorActionPreference = 'SilentlyContinue'
$logFile = Join-Path $env:TEMP 'release-uploader-gh-bootstrap.log'
"GitHub CLI bootstrap - $(Get-Date)" | Set-Content -Path $logFile

function Find-GhExe {
    $command = Get-Command 'gh' -ErrorAction SilentlyContinue
    if ($null -ne $command) { return $command.Source }
    foreach ($candidate in @(
        "$env:LOCALAPPDATA\GitHubCLI\gh.exe",
        "${env:ProgramFiles}\GitHub CLI\gh.exe",
        "${env:ProgramFiles(x86)}\GitHub CLI\gh.exe"
    )) {
        if (Test-Path $candidate) { return $candidate }
    }
    return $null
}

$found = Find-GhExe
if ($null -ne $found) {
    Write-Output "GH_CLI_ALREADY_INSTALLED: $found"
    exit 0
}

Write-Output 'BOOTSTRAP: installing GitHub CLI via winget'
winget install --id GitHub.cli --silent --accept-package-agreements --accept-source-agreements 2>&1 | Add-Content $logFile

$found = Find-GhExe
if ($null -ne $found) {
    Write-Output "GH_CLI_INSTALLED: $found"
    exit 0
}

Write-Output "BOOTSTRAP_FAILED: gh was not found. Details: $logFile"
exit 3
