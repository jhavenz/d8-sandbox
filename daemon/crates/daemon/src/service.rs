use anyhow::{Context, Result};
use std::path::PathBuf;
#[cfg(target_os = "macos")]
use std::process::Output;

#[cfg(target_os = "macos")]
const LABEL: &str = "dev.daemon8.daemon";

fn binary_path() -> Result<PathBuf> {
    std::env::current_exe()
        .context("failed to determine binary path")?
        .canonicalize()
        .context("failed to resolve binary path")
}

fn home_dir() -> PathBuf {
    dirs::home_dir().unwrap_or_else(|| PathBuf::from("."))
}

fn cargo_bin_dir() -> String {
    home_dir().join(".cargo/bin").display().to_string()
}

#[cfg(target_os = "linux")]
fn local_bin_dir() -> String {
    home_dir().join(".local/bin").display().to_string()
}

pub fn cmd_install() -> Result<()> {
    let binary = binary_path()?;
    let binary_str = binary.display().to_string();

    println!("Installing daemon8 service...");
    println!("  Binary: {binary_str}");

    #[cfg(target_os = "macos")]
    {
        let cfg = crate::config::load(None).unwrap_or_default();
        let chrome_endpoint = if !cfg.browser.path.is_empty() || cfg.browser.auto_connect {
            Some(cfg.browser.endpoint.clone())
        } else {
            None
        };
        install_launchd(&binary_str, chrome_endpoint.as_deref())?;
    }

    #[cfg(target_os = "linux")]
    {
        let cfg = crate::config::load(None).unwrap_or_default();
        let chrome_endpoint = if !cfg.browser.path.is_empty() || cfg.browser.auto_connect {
            Some(cfg.browser.endpoint.clone())
        } else {
            None
        };
        install_systemd(&binary_str, chrome_endpoint.as_deref())?;
    }

    #[cfg(any(target_os = "macos", target_os = "linux"))]
    {
        println!();
        println!("Daemon8 is now running. MCP clients connect to http://localhost:9077/mcp");
    }

    #[cfg(not(any(target_os = "macos", target_os = "linux")))]
    {
        eprintln!("  Windows autostart: place a shortcut to 'daemon8 serve' in:");
        eprintln!(r"    %APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup");
        eprintln!("  Or use Task Scheduler (run at logon, without elevation).");
    }

    Ok(())
}

pub fn cmd_uninstall() -> Result<()> {
    println!("Removing daemon8 service...");

    #[cfg(target_os = "macos")]
    uninstall_launchd()?;

    #[cfg(target_os = "linux")]
    uninstall_systemd()?;

    #[cfg(any(target_os = "macos", target_os = "linux"))]
    {
        println!();
        println!("Daemon8 service removed. Run 'daemon8 serve' to start manually.");
    }

    #[cfg(not(any(target_os = "macos", target_os = "linux")))]
    eprintln!("  Remove daemon8 from your Startup folder or Task Scheduler.");

    Ok(())
}

// ---------------------------------------------------------------------------
// macOS: launchd user agent
// ---------------------------------------------------------------------------

#[cfg(target_os = "macos")]
fn plist_path() -> PathBuf {
    home_dir()
        .join("Library/LaunchAgents")
        .join(format!("{LABEL}.plist"))
}

#[cfg(target_os = "macos")]
fn launchd_domain() -> String {
    // User LaunchAgents live in the per-login GUI domain.
    format!("gui/{}", unsafe { libc::geteuid() })
}

#[cfg(target_os = "macos")]
fn launchctl_message(output: &Output) -> String {
    let stderr = String::from_utf8_lossy(&output.stderr).trim().to_string();
    if !stderr.is_empty() {
        return stderr;
    }

    let stdout = String::from_utf8_lossy(&output.stdout).trim().to_string();
    if !stdout.is_empty() {
        return stdout;
    }

    format!("exit status {}", output.status)
}

#[cfg(target_os = "macos")]
fn install_launchd(binary: &str, chrome_endpoint: Option<&str>) -> Result<()> {
    let path = plist_path();
    let path_str = path.display().to_string();
    let cargo_bin = cargo_bin_dir();
    let domain = launchd_domain();
    let service_target = format!("{domain}/{LABEL}");

    if let Some(parent) = path.parent() {
        std::fs::create_dir_all(parent)
            .with_context(|| format!("creating {}", parent.display()))?;
    }

    let chrome_args = chrome_endpoint
        .map(|ep| format!("\n        <string>--browser</string>\n        <string>{ep}</string>"))
        .unwrap_or_default();

    let plist = format!(
        r#"<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN"
  "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>Label</key>
    <string>{LABEL}</string>
    <key>ProgramArguments</key>
    <array>
        <string>{binary}</string>
        <string>serve</string>{chrome_args}
    </array>
    <key>RunAtLoad</key>
    <true/>
    <key>KeepAlive</key>
    <true/>
    <key>StandardOutPath</key>
    <string>/dev/null</string>
    <key>StandardErrorPath</key>
    <string>/dev/null</string>
    <key>EnvironmentVariables</key>
    <dict>
        <key>PATH</key>
        <string>/usr/local/bin:/usr/bin:/bin:{cargo_bin}</string>
    </dict>
</dict>
</plist>"#
    );

    std::fs::write(&path, &plist).with_context(|| format!("writing {}", path.display()))?;
    println!("  Service: {}", path.display());

    // If already installed, boot it out first (upgrade/reinstall path).
    let _ = std::process::Command::new("launchctl")
        .args(["bootout", &domain, &path_str])
        .output();

    let output = std::process::Command::new("launchctl")
        .args(["bootstrap", &domain, &path_str])
        .output()
        .context("failed to run launchctl bootstrap")?;

    if output.status.success() {
        println!("  Loaded: launchctl bootstrap");
    } else {
        anyhow::bail!("launchctl bootstrap failed: {}", launchctl_message(&output));
    }

    let enable = std::process::Command::new("launchctl")
        .args(["enable", &service_target])
        .output()
        .context("failed to run launchctl enable")?;
    if !enable.status.success() {
        anyhow::bail!("launchctl enable failed: {}", launchctl_message(&enable));
    }

    let kickstart = std::process::Command::new("launchctl")
        .args(["kickstart", "-k", &service_target])
        .output()
        .context("failed to run launchctl kickstart")?;
    if !kickstart.status.success() {
        anyhow::bail!(
            "launchctl kickstart failed: {}",
            launchctl_message(&kickstart)
        );
    }

    // Wait for it to start
    for _ in 0..10 {
        std::thread::sleep(std::time::Duration::from_millis(500));
        if std::net::TcpStream::connect("127.0.0.1:9077").is_ok() {
            println!("  Status: running");
            return Ok(());
        }
    }

    println!("  Status: started (verifying health timed out, check 'daemon8 logs')");
    Ok(())
}

#[cfg(target_os = "macos")]
fn uninstall_launchd() -> Result<()> {
    let path = plist_path();
    let path_str = path.display().to_string();
    let domain = launchd_domain();

    if !path.exists() {
        println!("  Not installed (no plist found)");
        return Ok(());
    }

    let output = std::process::Command::new("launchctl")
        .args(["bootout", &domain, &path_str])
        .output()
        .context("failed to run launchctl bootout")?;

    if output.status.success() {
        println!("  Unloaded: launchctl bootout");
    } else {
        println!(
            "  Warning: launchctl bootout: {}",
            launchctl_message(&output)
        );
    }

    std::fs::remove_file(&path).with_context(|| format!("removing {}", path.display()))?;
    println!("  Removed: {}", path.display());
    Ok(())
}

// ---------------------------------------------------------------------------
// Linux: systemd user unit
// ---------------------------------------------------------------------------

#[cfg(target_os = "linux")]
fn unit_path() -> PathBuf {
    home_dir()
        .join(".config/systemd/user")
        .join("daemon8.service")
}

#[cfg(target_os = "linux")]
fn install_systemd(binary: &str, chrome_endpoint: Option<&str>) -> Result<()> {
    let path = unit_path();
    let cargo_bin = cargo_bin_dir();
    let local_bin = local_bin_dir();

    if let Some(parent) = path.parent() {
        std::fs::create_dir_all(parent)
            .with_context(|| format!("creating {}", parent.display()))?;
    }

    let chrome_args = chrome_endpoint
        .map(|ep| format!(" --browser {ep}"))
        .unwrap_or_default();

    let unit = format!(
        r#"[Unit]
Description=Daemon8 runtime observation layer
After=network.target

[Service]
Type=simple
ExecStart={binary} serve{chrome_args}
Restart=always
RestartSec=5
Environment=PATH=/usr/local/bin:/usr/bin:/bin:{cargo_bin}:{local_bin}

[Install]
WantedBy=default.target
"#
    );

    std::fs::write(&path, &unit).with_context(|| format!("writing {}", path.display()))?;
    println!("  Service: {}", path.display());

    let reload = std::process::Command::new("systemctl")
        .args(["--user", "daemon-reload"])
        .output()
        .context("failed to run systemctl daemon-reload")?;

    if !reload.status.success() {
        let stderr = String::from_utf8_lossy(&reload.stderr);
        anyhow::bail!("systemctl daemon-reload failed: {stderr}");
    }

    let enable = std::process::Command::new("systemctl")
        .args(["--user", "enable", "--now", "daemon8"])
        .output()
        .context("failed to run systemctl enable")?;

    if enable.status.success() {
        println!("  Enabled: systemctl --user enable --now daemon8");
    } else {
        let stderr = String::from_utf8_lossy(&enable.stderr);
        anyhow::bail!("systemctl enable failed: {stderr}");
    }

    // Wait for it to start
    for _ in 0..10 {
        std::thread::sleep(std::time::Duration::from_millis(500));
        if std::net::TcpStream::connect("127.0.0.1:9077").is_ok() {
            println!("  Status: running");
            return Ok(());
        }
    }

    println!("  Status: started (verifying health timed out, check 'daemon8 logs')");
    Ok(())
}

#[cfg(target_os = "linux")]
fn uninstall_systemd() -> Result<()> {
    let path = unit_path();

    if !path.exists() {
        println!("  Not installed (no unit file found)");
        return Ok(());
    }

    let _ = std::process::Command::new("systemctl")
        .args(["--user", "disable", "--now", "daemon8"])
        .output();
    println!("  Disabled: systemctl --user disable --now daemon8");

    std::fs::remove_file(&path).with_context(|| format!("removing {}", path.display()))?;
    println!("  Removed: {}", path.display());

    let _ = std::process::Command::new("systemctl")
        .args(["--user", "daemon-reload"])
        .output();

    Ok(())
}
