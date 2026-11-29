param([string]$Exe = "src-tauri\target\release\github-release-uploader.exe")

Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
Add-Type @"
using System;
using System.Text;
using System.Runtime.InteropServices;
public class CaptureWin {
    [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr hWnd);
    [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);
    [DllImport("user32.dll")] public static extern bool BringWindowToTop(IntPtr hWnd);
    [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
    [DllImport("user32.dll")] public static extern int GetWindowText(IntPtr hWnd, StringBuilder text, int count);
    [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr hWnd, out RECT r);
    [DllImport("user32.dll")] public static extern bool SetCursorPos(int X, int Y);
    [DllImport("user32.dll")] public static extern void mouse_event(uint flags, uint dx, uint dy, uint data, IntPtr extra);
    [StructLayout(LayoutKind.Sequential)] public struct RECT { public int Left, Top, Right, Bottom; }
}
"@

$outDir = Join-Path (Get-Location) "docs\images"
New-Item -ItemType Directory -Force -Path $outDir | Out-Null

# Ensure no editor/terminal can steal the screenshot.
(New-Object -ComObject Shell.Application).MinimizeAll()
Start-Sleep -Milliseconds 400
$process = Start-Process -FilePath $Exe -PassThru
Start-Sleep -Seconds 6

function Get-ForegroundTitle {
    $sb = New-Object System.Text.StringBuilder 256
    [CaptureWin]::GetWindowText([CaptureWin]::GetForegroundWindow(), $sb, 256) | Out-Null
    return $sb.ToString()
}

function Force-Focus {
    $hwnd = $process.MainWindowHandle
    for ($try = 0; $try -lt 4; $try++) {
        [CaptureWin]::ShowWindow($hwnd, 9) | Out-Null
        [CaptureWin]::BringWindowToTop($hwnd) | Out-Null
        [CaptureWin]::SetForegroundWindow($hwnd) | Out-Null
        Start-Sleep -Milliseconds 250
        $r = New-Object CaptureWin+RECT
        [CaptureWin]::GetWindowRect($hwnd, [ref]$r) | Out-Null
        [CaptureWin]::SetCursorPos($r.Left + 320, $r.Top + 20) | Out-Null
        [CaptureWin]::mouse_event(0x0002, 0, 0, 0, [IntPtr]::Zero)
        [CaptureWin]::mouse_event(0x0004, 0, 0, 0, [IntPtr]::Zero)
        Start-Sleep -Milliseconds 350
        if ((Get-ForegroundTitle) -like "*Release Uploader*") { return }
        (New-Object -ComObject Shell.Application).MinimizeAll()
        Start-Sleep -Milliseconds 250
    }
    throw "Could not bring Release Uploader to the foreground"
}

function Send-Key([string]$key) {
    Force-Focus
    [System.Windows.Forms.SendKeys]::SendWait($key)
    Start-Sleep -Milliseconds 750
}

function Get-IsDark {
    $probePath = Join-Path $outDir "theme-probe.png"
    Force-Focus
    $r = New-Object CaptureWin+RECT
    [CaptureWin]::GetWindowRect($process.MainWindowHandle, [ref]$r) | Out-Null
    $w = $r.Right - $r.Left
    $h = $r.Bottom - $r.Top
    $bmp = New-Object System.Drawing.Bitmap($w, $h)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.CopyFromScreen($r.Left, $r.Top, 0, 0, (New-Object System.Drawing.Size($w, $h)))
    $bmp.Save($probePath, [System.Drawing.Imaging.ImageFormat]::Png)
    $pixel = $bmp.GetPixel(700, 60)
    $g.Dispose(); $bmp.Dispose()
    Remove-Item $probePath -ErrorAction SilentlyContinue
    return ($pixel.R -lt 120)
}

function Ensure-Theme([bool]$dark) {
    for ($try = 0; $try -lt 8; $try++) {
        if ((Get-IsDark) -eq $dark) { return }
        Send-Key "{F7}"
        Start-Sleep -Milliseconds 400
    }
    throw "Could not switch theme to $(if ($dark) { 'dark' } else { 'light' })"
}

function Capture([string]$name) {
    Force-Focus
    $r = New-Object CaptureWin+RECT
    [CaptureWin]::GetWindowRect($process.MainWindowHandle, [ref]$r) | Out-Null
    $w = $r.Right - $r.Left
    $h = $r.Bottom - $r.Top
    $bmp = New-Object System.Drawing.Bitmap($w, $h)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.CopyFromScreen($r.Left, $r.Top, 0, 0, (New-Object System.Drawing.Size($w, $h)))
    $path = Join-Path $outDir "$name.png"
    $bmp.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)
    $g.Dispose(); $bmp.Dispose()
    Write-Output "captured $name ($w x $h) front=$(Get-ForegroundTitle)"
}

Ensure-Theme $true
Capture "login-dark"

Ensure-Theme $false
Capture "login-light"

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
    Ensure-Theme ($theme -eq "dark")
    foreach ($view in $views) {
        Send-Key $view.Key
        Capture "$($view.Name)-$theme"
    }
    Send-Key "{F9}"; Capture "setup-modal-$theme"; Send-Key "{F11}"
    Send-Key "{F10}"; Capture "drag-overlay-$theme"; Send-Key "{F11}"
}

if ($process -and -not $process.HasExited) { Stop-Process -Id $process.Id -Force }
Write-Output "done"
