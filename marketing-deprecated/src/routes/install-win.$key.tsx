import { createFileRoute } from '@tanstack/react-router'

const INSTALL_SCRIPT = `$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'

$LicenseKey  = "__LICENSE_KEY__"
$BaseUrl     = if ($env:DAEMON8_RELEASE_URL) { $env:DAEMON8_RELEASE_URL } else { "https://daemon8.ai/releases/latest" }
$InstallDir  = if ($env:DAEMON8_INSTALL_DIR) { $env:DAEMON8_INSTALL_DIR } else { "$env:LOCALAPPDATA\Programs\daemon8" }

Write-Host "[1/3] Downloading daemon8..."
$Tmp = Join-Path ([System.IO.Path]::GetTempPath()) "daemon8-install-$([System.IO.Path]::GetRandomFileName())"
New-Item -ItemType Directory -Force -Path $Tmp | Out-Null
$Archive = Join-Path $Tmp "daemon8.zip"
Invoke-WebRequest -Uri "$BaseUrl/daemon8-x86_64-pc-windows-msvc.zip" -OutFile $Archive
Expand-Archive -Path $Archive -DestinationPath $Tmp -Force

Write-Host "[2/3] Installing to $InstallDir..."
New-Item -ItemType Directory -Force -Path $InstallDir | Out-Null
Copy-Item (Join-Path $Tmp "daemon8.exe") (Join-Path $InstallDir "daemon8.exe") -Force
$LicenseSrc = Join-Path $Tmp "LICENSE"
if (Test-Path $LicenseSrc) { Copy-Item $LicenseSrc (Join-Path $InstallDir "LICENSE") -Force }

$CurrentPath = [Environment]::GetEnvironmentVariable("PATH", "User")
if ($CurrentPath -notlike "*$InstallDir*") {
    [Environment]::SetEnvironmentVariable("PATH", "$CurrentPath;$InstallDir", "User")
    $env:PATH += ";$InstallDir"
}
Remove-Item -Recurse -Force $Tmp

Write-Host "[3/3] Running setup..."
& (Join-Path $InstallDir "daemon8.exe") setup --license-key $LicenseKey
`

export const Route = createFileRoute('/install-win/$key')({
  component: () => {
    if (typeof window !== 'undefined') {
      window.location.href = '/dashboard'
    }
    return null
  },
  server: {
    handlers: {
      GET: async ({ params }) => {
        const { key } = params
        const validPrefix = key.startsWith('k_') || key.startsWith('f_')
        if (!key || !validPrefix || key.length < 26 || key.length > 34) {
          return new Response('invalid key', { status: 400, headers: { 'Content-Type': 'text/plain' } })
        }

        const script = INSTALL_SCRIPT.replace(/__LICENSE_KEY__/g, key)
        return new Response(script, {
          status: 200,
          headers: { 'Content-Type': 'text/plain; charset=utf-8' },
        })
      },
    },
  },
})
