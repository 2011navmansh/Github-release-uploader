param([string]$Exe = "src-tauri\target\release\github-release-uploader.exe")

Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
Add-Type @"
using System;
using System.Runtime.InteropServices;
public class Win32 {
    [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr hWnd);
    [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr hWnd, out RECT lpRect);
    [StructLayout(LayoutKind.Sequential)] public struct RECT { public int Left, Top, Right, Bottom; }
}
"@

$outDir = Join-Path (Get-Location) "docs\images"
New-Item -ItemType Directory -Force -Path $outDir | Out-Null

$process = Start-Process -FilePath $Exe -PassThru
Start-Sleep -Seconds 6

$wsh = New-Object -ComObject WScript.Shell

function Focus-App { $wsh.AppActivate($process.Id) | Out-Null; Start-Sleep -Milliseconds 350 }
function Send-Key([string]$key) { Focus-App; [System.Windows.Forms.SendKeys]::SendWait($key); Start-Sleep -Milliseconds 700 }
function Capture([string]$name) {
    Focus-App
    $rect = New-Object Win32+RECT
    [Win32]::GetWindowRect($process.MainWindowHandle, [ref]$rect) | Out-Null
    $width = $rect.Right - $rect.Left
    $height = $rect.Bottom - $rect.Top
    if ($width -le 0 -or $height -le 0) { throw "Could not read window rect for $name" }
    $bitmap = New-Object System.Drawing.Bitmap($width, $height)
    $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
    $graphics.CopyFromScreen($rect.Left, $rect.Top, 0, 0, (New-Object System.Drawing.Size($width, $height)))
    $path = Join-Path $outDir "$name.png"
    $bitmap.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)
    $graphics.Dispose(); $bitmap.Dispose()
    Write-Output "captured $name ($width x $height)"
}

# Login screen, both themes (F7 toggles theme).
Capture "login-dark"
Send-Key "{F7}"; Capture "login-light"; Send-Key "{F7}"

# Seed demo data into the store.
Send-Key "{F8}"

$views = @(
    @{ Key = "{F1}"; Name = "dashboard" },
    @{ Key = "{F2}"; Name = "releases" },
    @{ Key = "{F3}"; Name = "repos-auth" },
    @{ Key = "{F4}"; Name = "logs" },
    @{ Key = "{F5}"; Name = "bandwidth" },
    @{ Key = "{F6}"; Name = "settings" }
)

foreach ($theme in @("dark", "light")) {
    if ($theme -eq "light") { Send-Key "{F7}" }
    foreach ($view in $views) {
        Send-Key $view.Key
        Capture "$($view.Name)-$theme"
    }
    # Setup modal
    Send-Key "{F9}"; Capture "setup-modal-$theme"; Send-Key "{F11}"
    # Drag overlay
    Send-Key "{F10}"; Capture "drag-overlay-$theme"; Send-Key "{F11}"
}

Send-Key "{F1}"
if ($process -and -not $process.HasExited) { Stop-Process -Id $process.Id -Force }
Write-Output "done"
