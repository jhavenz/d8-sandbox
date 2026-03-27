use anyhow::{Context, Result};
use std::path::PathBuf;

const LABEL: &str = "dev.daemonai.daemon";

fn binary_path() -> Result<PathBuf> {
    std::env::current_exe()
        .context("failed to determine binary path")?
        .canonicalize()
        .context("failed to resolve binary path")
}

fn home_dir() -> PathBuf {
    std::env::var("HOME")
        .map(PathBuf::from)
        .unwrap_or_else(|_| PathBuf::from("/tmp"))
}

fn cargo_bin_dir() -> String {
    home_dir().join(".cargo/bin").display().to_string()
}

pub fn cmd_install() -> Result<()> {
    let binary = binary_path()?;
    let binary_str = binary.display().to_string();

    println!("Installing daemonai service...");
    println!("  Binary: {binary_str}");

    #[cfg(target_os = "macos")]
    {
        install_launchd(&binary_str)?;
    }

    #[cfg(target_os = "linux")]
    {
        install_systemd(&binary_str)?;
    }

    #[cfg(not(any(target_os = "macos", target_os = "linux")))]
    {
        anyhow::bail!("Service installation not supported on this platform. Run 'daemonai serve' manually.");
    }

    println!();
    println!("DaemonAI is now running. MCP clients connect to http://localhost:9077/mcp");
    Ok(())
}

pub fn cmd_uninstall() -> Result<()> {
    println!("Removing daemonai service...");

    #[cfg(target_os = "macos")]
    {
        uninstall_launchd()?;
    }

    #[cfg(target_os = "linux")]
    {
        uninstall_systemd()?;
    }

    #[cfg(not(any(target_os = "macos", target_os = "linux")))]
    {
        anyhow::bail!("Service removal not supported on this platform.");
    }

    println!();
    println!("DaemonAI service removed. Run 'daemonai serve' to start manually.");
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
fn install_launchd(binary: &str) -> Result<()> {
    let path = plist_path();
    let cargo_bin = cargo_bin_dir();

    if let Some(parent) = path.parent() {
        std::fs::create_dir_all(parent)
            .with_context(|| format!("creating {}", parent.display()))?;
    }

    // If already installed, unload first (upgrade path)
    if path.exists() {
        let _ = std::process::Command::new("launchctl")
            .args(["unload", &path.display().to_string()])
            .output();
    }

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
        <string>serve</string>
        <string>--chrome</string>
        <string>http://localhost:9222</string>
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

    std::fs::write(&path, &plist)
        .with_context(|| format!("writing {}", path.display()))?;
    println!("  Service: {}", path.display());

    let output = std::process::Command::new("launchctl")
        .args(["load", &path.display().to_string()])
        .output()
        .context("failed to run launchctl load")?;

    if output.status.success() {
        println!("  Loaded: launchctl load");
    } else {
        let stderr = String::from_utf8_lossy(&output.stderr);
        anyhow::bail!("launchctl load failed: {stderr}");
    }

    // Wait for it to start
    for _ in 0..10 {
        std::thread::sleep(std::time::Duration::from_millis(500));
        if std::net::TcpStream::connect("127.0.0.1:9077").is_ok() {
            println!("  Status: running");
            return Ok(());
        }
    }

    println!("  Status: started (verifying health timed out, check 'daemonai logs')");
    Ok(())
}

#[cfg(target_os = "macos")]
fn uninstall_launchd() -> Result<()> {
    let path = plist_path();

    if !path.exists() {
        println!("  Not installed (no plist found)");
        return Ok(());
    }

    let output = std::process::Command::new("launchctl")
        .args(["unload", &path.display().to_string()])
        .output()
        .context("failed to run launchctl unload")?;

    if output.status.success() {
        println!("  Unloaded: launchctl unload");
    } else {
        let stderr = String::from_utf8_lossy(&output.stderr);
        println!("  Warning: launchctl unload: {stderr}");
    }

    std::fs::remove_file(&path)
        .with_context(|| format!("removing {}", path.display()))?;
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
        .join("daemonai.service")
}

#[cfg(target_os = "linux")]
fn install_systemd(binary: &str) -> Result<()> {
    let path = unit_path();
    let cargo_bin = cargo_bin_dir();

    if let Some(parent) = path.parent() {
        std::fs::create_dir_all(parent)
            .with_context(|| format!("creating {}", parent.display()))?;
    }

    let unit = format!(
        r#"[Unit]
Description=DaemonAI runtime observation layer
After=network.target

[Service]
Type=simple
ExecStart={binary} serve --chrome http://localhost:9222
Restart=always
RestartSec=5
Environment=PATH=/usr/local/bin:/usr/bin:/bin:{cargo_bin}

[Install]
WantedBy=default.target
"#
    );

    std::fs::write(&path, &unit)
        .with_context(|| format!("writing {}", path.display()))?;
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
        .args(["--user", "enable", "--now", "daemonai"])
        .output()
        .context("failed to run systemctl enable")?;

    if enable.status.success() {
        println!("  Enabled: systemctl --user enable --now daemonai");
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

    println!("  Status: started (verifying health timed out, check 'daemonai logs')");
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
        .args(["--user", "disable", "--now", "daemonai"])
        .output();
    println!("  Disabled: systemctl --user disable --now daemonai");

    std::fs::remove_file(&path)
        .with_context(|| format!("removing {}", path.display()))?;
    println!("  Removed: {}", path.display());

    let _ = std::process::Command::new("systemctl")
        .args(["--user", "daemon-reload"])
        .output();

    Ok(())
}
