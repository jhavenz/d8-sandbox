# Daemon8 installer for Windows
# Usage: irm https://daemon8.ai/install/<KEY>.ps1 | iex
#
# When served from havy.tech, $LicenseKey is injected per-user.

param(
    [string]$LicenseKey = $env:DAEMON8_LICENSE_KEY,
    [string]$InstallDir = "$env:LOCALAPPDATA\Programs\daemon8"
)

$ErrorActionPreference = "Stop"
$BaseUrl = if ($env:DAEMON8_RELEASE_URL) { $env:DAEMON8_RELEASE_URL } else { "https://daemon8.ai/releases/latest" }

$Arch = if ([Environment]::Is64BitOperatingSystem) { "x86_64" } else { Write-Error "32-bit not supported"; exit 1 }
$Target = "$Arch-pc-windows-msvc"
$Archive = "daemon8-$Target.zip"
$Url = "$BaseUrl/$Archive"

Write-Host "Installing Daemon8..."
Write-Host "  Platform: $Target"
Write-Host "  From:     $Url"
Write-Host "  To:       $InstallDir\daemon8.exe"

$TmpDir = New-TemporaryFile | ForEach-Object { Remove-Item $_; New-Item -ItemType Directory -Path $_ }

try {
    Invoke-WebRequest -Uri $Url -OutFile "$TmpDir\$Archive" -UseBasicParsing
    Expand-Archive -Path "$TmpDir\$Archive" -DestinationPath $TmpDir -Force

    if (-not (Test-Path "$TmpDir\daemon8.exe")) {
        Write-Error "Binary not found in archive"
        exit 1
    }

    New-Item -ItemType Directory -Path $InstallDir -Force | Out-Null
    Move-Item "$TmpDir\daemon8.exe" "$InstallDir\daemon8.exe" -Force
    Write-Host "  Installed: $InstallDir\daemon8.exe"

    # Add to PATH if not already there
    $UserPath = [Environment]::GetEnvironmentVariable("PATH", "User")
    if ($UserPath -notlike "*$InstallDir*") {
        [Environment]::SetEnvironmentVariable("PATH", "$UserPath;$InstallDir", "User")
        Write-Host "  PATH:      added $InstallDir"
    }

    # Write license key
    if ($LicenseKey) {
        $ConfigDir = "$env:APPDATA\daemon8"
        New-Item -ItemType Directory -Path $ConfigDir -Force | Out-Null
        $ConfigFile = "$ConfigDir\config.toml"

        if (-not (Test-Path $ConfigFile)) {
            Set-Content -Path $ConfigFile -Value "[licensing]`nkey = `"$LicenseKey`""
        }
        Write-Host "  License:   written to $ConfigFile"
    }

    Write-Host ""
    Write-Host "Daemon8 installed successfully."
    Write-Host ""
    Write-Host "  Start daemon:     daemon8 serve"
    Write-Host "  Check status:     daemon8 status"
    Write-Host ""
    Write-Host "  Restart your terminal for PATH changes to take effect."
}
finally {
    Remove-Item -Recurse -Force $TmpDir -ErrorAction SilentlyContinue
}
