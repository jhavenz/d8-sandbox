# DaemonAI installer for Windows
# Usage: irm https://daemonai.havy.tech/install/<KEY>.ps1 | iex
#
# When served from havy.tech, $LicenseKey is injected per-user.

param(
    [string]$LicenseKey = $env:DAEMONAI_LICENSE_KEY,
    [string]$InstallDir = "$env:LOCALAPPDATA\Programs\daemonai"
)

$ErrorActionPreference = "Stop"
$BaseUrl = if ($env:DAEMONAI_RELEASE_URL) { $env:DAEMONAI_RELEASE_URL } else { "https://daemonai.havy.tech/releases/latest" }

$Arch = if ([Environment]::Is64BitOperatingSystem) { "x86_64" } else { Write-Error "32-bit not supported"; exit 1 }
$Target = "$Arch-pc-windows-msvc"
$Archive = "daemonai-$Target.zip"
$Url = "$BaseUrl/$Archive"

Write-Host "Installing DaemonAI..."
Write-Host "  Platform: $Target"
Write-Host "  From:     $Url"
Write-Host "  To:       $InstallDir\daemonai.exe"

$TmpDir = New-TemporaryFile | ForEach-Object { Remove-Item $_; New-Item -ItemType Directory -Path $_ }

try {
    Invoke-WebRequest -Uri $Url -OutFile "$TmpDir\$Archive" -UseBasicParsing
    Expand-Archive -Path "$TmpDir\$Archive" -DestinationPath $TmpDir -Force

    if (-not (Test-Path "$TmpDir\daemonai.exe")) {
        Write-Error "Binary not found in archive"
        exit 1
    }

    New-Item -ItemType Directory -Path $InstallDir -Force | Out-Null
    Move-Item "$TmpDir\daemonai.exe" "$InstallDir\daemonai.exe" -Force
    Write-Host "  Installed: $InstallDir\daemonai.exe"

    # Add to PATH if not already there
    $UserPath = [Environment]::GetEnvironmentVariable("PATH", "User")
    if ($UserPath -notlike "*$InstallDir*") {
        [Environment]::SetEnvironmentVariable("PATH", "$UserPath;$InstallDir", "User")
        Write-Host "  PATH:      added $InstallDir"
    }

    # Write license key
    if ($LicenseKey) {
        $ConfigDir = "$env:APPDATA\daemonai"
        New-Item -ItemType Directory -Path $ConfigDir -Force | Out-Null
        $ConfigFile = "$ConfigDir\config.toml"

        if (-not (Test-Path $ConfigFile)) {
            Set-Content -Path $ConfigFile -Value "[licensing]`nkey = `"$LicenseKey`""
        }
        Write-Host "  License:   written to $ConfigFile"
    }

    Write-Host ""
    Write-Host "DaemonAI installed successfully."
    Write-Host ""
    Write-Host "  Start daemon:     daemonai serve"
    Write-Host "  Check status:     daemonai status"
    Write-Host ""
    Write-Host "  Restart your terminal for PATH changes to take effect."
}
finally {
    Remove-Item -Recurse -Force $TmpDir -ErrorAction SilentlyContinue
}
