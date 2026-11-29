param([string]$Exe = "src-tauri\target\release\github-release-uploader.exe")

Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
Add-Type @"
using System;
using System.Runtime.InteropServices;
public class CaptureWin {
    [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr hWnd);
    [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);
    [DllImport("user32.dll")] public static extern bool BringWindowToTop(IntPtr hWnd);
    [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
    [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr hWnd, out RECT r);
    [DllImport("user32.dll")] public static extern bool SetCursorPos(int X, int Y);
    [DllImport("user32.dll")] public static extern void mouse_event(uint flags, uint dx, uint dy, uint data, IntPtr extra);
    [StructLayout(LayoutKind.Sequential)] public struct RECT { public int Left, Top, Right, Bottom; }
}
"@

$outDir = Join-Path (Get-Location) "docs\images"
New-Item -ItemType Directory -Force -Path $outDir | Out-Null
$process = Start-Process -FilePath $Exe -PassThru
Start-Sleep -Seconds 6

function Force-Focus {
    $hwnd = $process.MainWindowHandle
    [CaptureWin]::ShowWindow($hwnd, 9) | Out-Null
    [CaptureWin]::BringWindowToTop($hwnd) | Out-Null
    [CaptureWin]::SetForegroundWindow($hwnd) | Out-Null
    Start-Sleep -Milliseconds 250
    $r = New-Object CaptureWin+RECT
    [CaptureWin]::GetWindowRect($hwnd, [ref]$r) | Out-Null
    # Click the title bar (not a control) to guarantee activation.
    [CaptureWin]::SetCursorPos($r.Left + 300, $r.Top + 20) | Out-Null
    [CaptureWin]::mouse_event(0x0002, 0, 0, 0, [IntPtr]::Zero)
    [CaptureWin]::mouse_event(0x0004, 0, 0, 0, [IntPtr]::Zero)
    Start-Sleep -Milliseconds 400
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
    $pixel = $bmp.GetPixel(4, 200)
    $g.Dispose(); $bmp.Dispose()
    Write-Output "$name pixel=$($pixel.R),$($pixel.G),$($pixel.B)"
}

# Normalise to dark theme: sample pixel decides whether F7 is needed.
Capture "login-check"
$img = [System.Drawing.Image]::FromFile((Join-Path $outDir "login-check.png"))
$p = $img.GetPixel(4, 200)
$img.Dispose()
$isDark = ($p.R -lt 60 -and $p.G -lt 60 -and $p.B -lt 60)
if (-not $isDark) {
    Force-Focus
    [System.Windows.Forms.SendKeys]::SendWait("{F7}")
    Start-Sleep -Milliseconds 900
}
Capture "login-dark"
Remove-Item (Join-Path $outDir "login-check.png") -ErrorAction SilentlyContinue

# Restore light theme and recapture for a matching pair.
Force-Focus
[System.Windows.Forms.SendKeys]::SendWait("{F7}")
Start-Sleep -Milliseconds 900
Capture "login-light"

if ($process -and -not $process.HasExited) { Stop-Process -Id $process.Id -Force }
Write-Output "done"
