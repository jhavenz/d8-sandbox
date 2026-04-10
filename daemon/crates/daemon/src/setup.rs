use std::path::{Path, PathBuf};

use anyhow::{Context, Result};

use crate::config;

// ---------------------------------------------------------------------------
// daemon8 setup -- interactive wizard
// ---------------------------------------------------------------------------

fn print_banner() {
    let dim = "\x1b[2m";
    let blue = "\x1b[34;1m";
    let reset = "\x1b[0m";
    eprintln!();
    eprintln!("  {dim}╔══════════════════════╗{reset}");
    eprintln!("  {dim}║    D A E M O N  {blue}8{dim}    ║{reset}");
    eprintln!("  {dim}╚══════════════════════╝{reset}");
    eprintln!();
}

pub async fn cmd_setup(license_key: Option<String>) -> Result<()> {
    print_banner();
    cliclack::intro("Setup")?;

    let config_dir = config::config_dir();
    let config_path = config_dir.join("config.toml");

    // Step 1: License key
    setup_license(&config_path, license_key).await?;

    // Step 2: Browser selection
    setup_browser(&config_path)?;

    // Step 3: AI tool MCP configs
    setup_mcp_configs()?;

    // Step 4: System service
    setup_service()?;

    // Step 5: Health check
    run_health_check().await;

    // Legal block
    eprintln!();
    eprintln!("  Daemon8 is software by Havy.tech LLC.");
    eprintln!("  Terms:    https://daemon8.ai/terms");
    eprintln!("  Privacy:  https://daemon8.ai/privacy");
    if let Some(p) = installed_license_path() {
        eprintln!("  License:  {}", p.display());
    }
    eprintln!();

    // License / account info -- fetch with a short timeout, degrade gracefully.
    let key = read_license_key(&config_path);
    if let Some(ref k) = key
        && let Some(summary) = fetch_account_summary(k).await
    {
        if summary.is_trial
            && let Some(days) = summary.trial_days_remaining
        {
            eprintln!("  Trial:         {days} days remaining");
        }
        if summary.license_count > 1 {
            eprintln!(
                "  License:       {} of {} total",
                summary.license_index, summary.license_count
            );
        }
        eprintln!(
            "  Reassignments: {} remaining this month",
            summary.reassignments_remaining
        );
        eprintln!("  Dashboard:     https://daemon8.ai/dashboard");
        eprintln!();
    }

    cliclack::outro("Daemon8 is successfully installed! The time to build is now!!")?;

    eprintln!();
    eprintln!("  Quick commands:");
    eprintln!("    daemon8 status                        check if daemon is running");
    eprintln!("    daemon8 license status                view license details");
    eprintln!("    daemon8 config set browser.path \"...\" change default browser");
    eprintln!();

    Ok(())
}

// ---------------------------------------------------------------------------
// Step 1: License
// ---------------------------------------------------------------------------

async fn setup_license(config_path: &Path, pre_supplied: Option<String>) -> Result<()> {
    // Installer passes key via --license-key; env var is a secondary fallback.
    // Either source skips the interactive prompt and writes directly.
    let pre_supplied = pre_supplied.or_else(|| {
        std::env::var("DAEMON8_LICENSE_KEY")
            .ok()
            .filter(|k| !k.is_empty())
    });

    if let Some(key) = pre_supplied {
        write_license_key(config_path, &key)?;
        cliclack::log::success("License key configured")?;
        let spinner = cliclack::spinner();
        spinner.start("Validating license...");
        match validate_key(&key).await {
            Ok(msg) => spinner.stop(msg),
            Err(e) => {
                spinner.stop(format!("Validation failed: {e}"));
                cliclack::log::warning(
                    "License could not be verified. Run 'daemon8 license activate' to retry.",
                )?;
            }
        }
        return Ok(());
    }

    let existing_key = read_license_key(config_path);

    if let Some(ref key) = existing_key {
        let masked = mask_key(key);
        cliclack::log::info(format!("License key: {masked}"))?;

        let spinner = cliclack::spinner();
        spinner.start("Validating license...");

        match validate_key(key).await {
            Ok(msg) => spinner.stop(msg),
            Err(e) => {
                spinner.stop(format!("Validation failed: {e}"));
                cliclack::log::warning(
                    "License could not be verified. The daemon will retry on startup.",
                )?;
            }
        }
    } else {
        let key: String = cliclack::input("License key")
            .placeholder("k_...")
            .validate(|input: &String| {
                if input.starts_with("k_") && input.len() >= 26 && input.len() <= 30 {
                    Ok(())
                } else {
                    Err("License key must start with k_ and be 26-30 characters (get yours at https://daemon8.ai)")
                }
            })
            .interact()?;

        write_license_key(config_path, &key)?;
        cliclack::log::success("License key saved")?;

        let spinner = cliclack::spinner();
        spinner.start("Validating license...");
        match validate_key(&key).await {
            Ok(msg) => spinner.stop(msg),
            Err(e) => {
                spinner.stop(format!("Validation failed: {e}"));
                cliclack::log::warning(
                    "License could not be verified. The daemon will retry on startup.",
                )?;
            }
        }
    }

    Ok(())
}

fn read_license_key(config_path: &Path) -> Option<String> {
    let contents = std::fs::read_to_string(config_path).ok()?;
    let table: toml::Table = contents.parse().ok()?;
    table
        .get("licensing")?
        .as_table()?
        .get("key")?
        .as_str()
        .filter(|k| !k.is_empty())
        .map(String::from)
}

fn mask_key(key: &str) -> String {
    if key.len() <= 8 {
        return key.to_string();
    }
    let prefix = &key[..4];
    let suffix = &key[key.len() - 4..];
    format!("{prefix}...{suffix}")
}

fn write_license_key(config_path: &Path, key: &str) -> Result<()> {
    if let Some(parent) = config_path.parent() {
        std::fs::create_dir_all(parent)?;
    }

    if config_path.exists() {
        let contents = std::fs::read_to_string(config_path)?;
        let mut table: toml::Table = contents.parse().unwrap_or_default();
        let licensing = table
            .entry("licensing")
            .or_insert_with(|| toml::Value::Table(toml::Table::new()))
            .as_table_mut()
            .context("licensing section is not a table")?;
        licensing.insert("key".to_string(), toml::Value::String(key.to_string()));
        std::fs::write(config_path, toml::to_string_pretty(&table)?)?;
    } else {
        let content = format!("[licensing]\nkey = \"{key}\"\n");
        std::fs::write(config_path, content)?;
    }
    Ok(())
}

async fn validate_key(key: &str) -> Result<String> {
    let machine = crate::license::machine_id_public();
    let body = serde_json::json!({ "key": key, "machine": machine });

    let client = reqwest::Client::builder()
        .timeout(std::time::Duration::from_secs(10))
        .build()?;

    let resp = client
        .post(crate::license::license_server_url())
        .json(&body)
        .send()
        .await
        .context("could not reach license server")?;

    match resp.status().as_u16() {
        200 => {
            let token = resp.text().await?;
            let cache_path = config::config_dir().join("token.cache");
            if let Err(e) = std::fs::write(&cache_path, &token) {
                tracing::warn!("failed to cache license token: {e}");
            }
            Ok("License valid".to_string())
        }
        401 => anyhow::bail!(
            "license key not recognized -- check your key at https://daemon8.ai/dashboard"
        ),
        402 => anyhow::bail!("subscription expired -- renew at https://daemon8.ai/dashboard"),
        403 => {
            anyhow::bail!("license bound to another machine -- deactivate it from your dashboard")
        }
        status => anyhow::bail!("server returned HTTP {status}"),
    }
}

struct AccountSummary {
    trial_days_remaining: Option<i64>,
    license_count: u32,
    license_index: u32,
    reassignments_remaining: u32,
    is_trial: bool,
}

async fn fetch_account_summary(key: &str) -> Option<AccountSummary> {
    let url_str = crate::license::license_server_url();
    let base = url_str
        .trim_end_matches("/api/validate")
        .trim_end_matches("/validate");
    let machine = crate::license::machine_id_public();
    let url = format!("{base}/api/account-summary?key={key}&machine={machine}");

    let client = reqwest::Client::builder()
        .timeout(std::time::Duration::from_secs(3))
        .build()
        .ok()?;

    let resp = client.get(&url).send().await.ok()?;
    if !resp.status().is_success() {
        return None;
    }

    let v: serde_json::Value = resp.json().await.ok()?;
    Some(AccountSummary {
        trial_days_remaining: v["trial_days_remaining"].as_i64(),
        license_count: v["license_count"].as_u64().unwrap_or(1) as u32,
        license_index: v["license_index"].as_u64().unwrap_or(1) as u32,
        reassignments_remaining: v["reassignments_remaining"].as_u64().unwrap_or(0) as u32,
        is_trial: v["is_trial"].as_bool().unwrap_or(false),
    })
}

// ---------------------------------------------------------------------------
// Step 2: Browser
// ---------------------------------------------------------------------------

fn setup_browser(config_path: &Path) -> Result<()> {
    let existing = read_config_value(config_path, "browser", "path");
    let browsers = daemon8_chrome::find_all_chromium_browsers();

    if let Some(ref path) = existing
        && !path.is_empty()
        && std::path::Path::new(path).exists()
    {
        cliclack::log::info(format!("Browser: {path}"))?;
        return Ok(());
    }
    if existing.as_ref().is_some_and(|p| !p.is_empty()) {
        cliclack::log::warning("Configured browser path no longer exists. Reselecting.")?;
    }

    if browsers.is_empty() {
        cliclack::log::warning(
            "No Chromium-based browser detected. Browser observation will be unavailable.",
        )?;
        return Ok(());
    }

    if browsers.len() == 1 {
        let (name, path) = &browsers[0];
        cliclack::log::info(format!("Browser: {name}"))?;
        write_config_value(
            config_path,
            "browser",
            "path",
            path.to_string_lossy().as_ref(),
        )?;
        return Ok(());
    }

    let names: Vec<&str> = browsers.iter().map(|(n, _)| n.as_str()).collect();
    cliclack::log::info(format!("Found on this machine: {}", names.join(", ")))?;

    let mut items: Vec<(String, String, String)> = browsers
        .iter()
        .map(|(name, path)| {
            (
                path.to_string_lossy().to_string(),
                name.clone(),
                String::new(),
            )
        })
        .collect();
    items.push((
        "none".to_string(),
        "None".to_string(),
        "skip browser integration".to_string(),
    ));

    let selected: String = cliclack::select("Which browser should Daemon8 use by default?")
        .items(
            &items
                .iter()
                .map(|(v, l, h)| (v.as_str(), l.as_str(), h.as_str()))
                .collect::<Vec<_>>(),
        )
        .interact()?
        .to_string();

    if selected != "none" {
        write_config_value(config_path, "browser", "path", &selected)?;
    }

    Ok(())
}

// ---------------------------------------------------------------------------
// Step 3: MCP configs for AI tools
// ---------------------------------------------------------------------------

fn setup_mcp_configs() -> Result<()> {
    let tools = detect_ai_tools();

    if tools.is_empty() {
        cliclack::log::info("No AI tools detected. You can configure MCP manually later.")?;
        return Ok(());
    }

    let mut configured = 0u32;
    let mut skipped = 0u32;

    for (name, config_path, already) in &tools {
        if *already {
            cliclack::log::info(format!("{name}: already configured"))?;
            skipped += 1;
            continue;
        }

        let should_configure: bool = cliclack::confirm(format!("Configure {name}?"))
            .initial_value(true)
            .interact()?;

        if should_configure {
            if let Err(e) = write_mcp_config(name, config_path) {
                cliclack::log::error(format!("{name}: {e}"))?;
            } else {
                cliclack::log::success(format!("{name}: MCP config written"))?;
                configured += 1;
            }
        }
    }

    if configured > 0 || skipped > 0 {
        cliclack::log::info(format!("{configured} configured, {skipped} already set up"))?;
    }

    Ok(())
}

fn detect_ai_tools() -> Vec<(&'static str, PathBuf, bool)> {
    let home = dirs_home();
    let mut tools = Vec::new();

    let checks: &[(&str, &str, &str)] = &[
        ("Claude Code", ".claude.json", ".claude"),
        ("Cursor", ".cursor/mcp.json", ".cursor"),
        (
            "Windsurf",
            ".codeium/windsurf/mcp_config.json",
            ".codeium/windsurf",
        ),
    ];

    for (name, config_rel, detect_dir) in checks {
        let config_path = home.join(config_rel);
        if home_dir_exists(detect_dir) {
            let already = config_path.exists()
                && std::fs::read_to_string(&config_path)
                    .ok()
                    .and_then(|c| serde_json::from_str::<serde_json::Value>(&c).ok())
                    .and_then(|v| {
                        v.get("mcpServers")?
                            .as_object()
                            .map(|m| m.contains_key("daemon8"))
                    })
                    .unwrap_or(false);
            tools.push((*name, config_path.clone(), already));
        }
    }

    tools
}

fn write_mcp_config(tool_name: &str, config_path: &Path) -> Result<()> {
    if let Some(parent) = config_path.parent() {
        std::fs::create_dir_all(parent)?;
    }

    // Claude Code's restricted PATH won't resolve bare "daemon8"; use the absolute path.
    let binary_path =
        std::env::current_exe().unwrap_or_else(|_| std::path::PathBuf::from("daemon8"));

    let daemon8_entry = serde_json::json!({
        "type": "http",
        "url": "http://localhost:9077/mcp"
    });

    let channel_entry = serde_json::json!({
        "command": binary_path.to_string_lossy(),
        "args": ["channel"]
    });

    let include_channel = tool_name == "Claude Code";

    // For Claude Code, prefer the official CLI interface which safely patches the JSON.
    if tool_name == "Claude Code" {
        let http_ok = std::process::Command::new("claude")
            .args([
                "mcp",
                "add",
                "--transport",
                "http",
                "daemon8",
                "http://localhost:9077/mcp",
            ])
            .status()
            .map(|s| s.success())
            .unwrap_or(false);

        if http_ok {
            // Also add the stdio channel sidecar.
            let _ = std::process::Command::new("claude")
                .args([
                    "mcp",
                    "add",
                    "--transport",
                    "stdio",
                    "daemon8-channel",
                    binary_path.to_str().unwrap_or("daemon8"),
                    "--",
                    "channel",
                ])
                .status();
            return Ok(());
        }
        // Fall through to manual JSON patch if CLI not available.
    }

    // Manual JSON patch: surgical edit of mcpServers only, atomic rename to avoid
    // corrupting the file if the write is interrupted.
    if config_path.exists() {
        let contents = std::fs::read_to_string(config_path)?;
        let mut json: serde_json::Value =
            serde_json::from_str(&contents).unwrap_or_else(|_| serde_json::json!({}));

        let servers = json
            .as_object_mut()
            .context("config is not a JSON object")?
            .entry("mcpServers")
            .or_insert_with(|| serde_json::json!({}));

        if let Some(obj) = servers.as_object_mut() {
            obj.insert("daemon8".to_string(), daemon8_entry);
            if include_channel {
                obj.insert("daemon8-channel".to_string(), channel_entry);
            }
        }

        let tmp = config_path.with_extension("tmp");
        std::fs::write(&tmp, serde_json::to_string_pretty(&json)?)?;
        std::fs::rename(&tmp, config_path)?;
    } else {
        let mut servers = serde_json::json!({ "daemon8": daemon8_entry });
        if include_channel {
            servers
                .as_object_mut()
                .unwrap()
                .insert("daemon8-channel".to_string(), channel_entry);
        }
        let json = serde_json::json!({ "mcpServers": servers });
        std::fs::write(config_path, serde_json::to_string_pretty(&json)?)?;
    }

    Ok(())
}

// ---------------------------------------------------------------------------
// Step 4: System service
// ---------------------------------------------------------------------------

fn setup_service() -> Result<()> {
    if service_installed() {
        let addr: std::net::SocketAddr = "127.0.0.1:9077".parse().unwrap();
        let running =
            std::net::TcpStream::connect_timeout(&addr, std::time::Duration::from_secs(1)).is_ok();

        if running {
            cliclack::log::info("System service: running")?;
            return Ok(());
        }

        let repair: bool = cliclack::confirm("System service registered but not running. Repair?")
            .initial_value(true)
            .interact()?;

        if !repair {
            cliclack::log::warning("Run 'daemon8 install' to repair later.")?;
            return Ok(());
        }

        let spinner = cliclack::spinner();
        spinner.start("Repairing system service...");
        match crate::service::cmd_install() {
            Ok(()) => spinner.stop("System service repaired"),
            Err(e) => {
                spinner.stop(format!("Repair failed: {e}"));
                cliclack::log::warning("Run 'daemon8 install' to try again.")?;
            }
        }
        return Ok(());
    }

    cliclack::log::info("Recommended: starts automatically at login and restarts on crash.")?;
    let should_install: bool = cliclack::confirm("Install Daemon8 as a system service?")
        .initial_value(true)
        .interact()?;

    if should_install {
        let spinner = cliclack::spinner();
        spinner.start("Registering system service...");
        match crate::service::cmd_install() {
            Ok(()) => spinner.stop("System service registered"),
            Err(e) => {
                spinner.stop(format!("Service registration failed: {e}"));
                cliclack::log::warning("Run 'daemon8 install' later to try again.")?;
            }
        }
    }

    Ok(())
}

fn service_installed() -> bool {
    #[cfg(target_os = "macos")]
    {
        let plist = dirs_home().join("Library/LaunchAgents/dev.daemon8.daemon.plist");
        plist.exists()
    }

    #[cfg(target_os = "linux")]
    {
        let unit = dirs_home().join(".config/systemd/user/daemon8.service");
        unit.exists()
    }

    #[cfg(windows)]
    {
        std::process::Command::new("schtasks")
            .args(["/Query", "/TN", "Daemon8"])
            .stdout(std::process::Stdio::null())
            .stderr(std::process::Stdio::null())
            .status()
            .map(|s| s.success())
            .unwrap_or(false)
    }

    #[cfg(not(any(target_os = "macos", target_os = "linux", windows)))]
    false
}

// ---------------------------------------------------------------------------
// Step 5: Health check
// ---------------------------------------------------------------------------

async fn run_health_check() {
    let spinner = cliclack::spinner();
    spinner.start("Verifying daemon is running...");

    for attempt in 1..=8u8 {
        tokio::time::sleep(std::time::Duration::from_millis(750)).await;
        if let Ok(resp) = reqwest::get("http://127.0.0.1:9077/health").await
            && resp.status().is_success()
        {
            spinner.stop("Daemon8 is running on port 9077");
            return;
        }
        if attempt < 8 {
            spinner.start(format!("Waiting for daemon to start ({attempt}/8)..."));
        }
    }

    spinner.stop("Daemon8 is not running yet");
    let _ = cliclack::log::warning(
        "The system service may need a moment to start. Run 'daemon8 status' to check.",
    );
}

// ---------------------------------------------------------------------------
// daemon8 license status / activate
// ---------------------------------------------------------------------------

pub fn cmd_license_status(json: bool) -> Result<()> {
    let config_dir = config::config_dir();
    let config_path = config_dir.join("config.toml");

    let key = read_license_key(&config_path).unwrap_or_else(|| "(not configured)".to_string());
    let masked = if key.starts_with("k_") {
        mask_key(&key)
    } else {
        key.clone()
    };

    let machine = crate::license::machine_id_public();
    let machine_short = if machine.len() > 12 {
        format!("{}...", &machine[..12])
    } else {
        machine.clone()
    };

    let cache_path = config_dir.join("token.cache");
    let (status, expires) = if cache_path.exists() {
        let mut exp = String::new();
        if let Ok(token) = std::fs::read_to_string(&cache_path)
            && let Some(payload) = decode_token_payload(&token)
            && let Some(e) = payload.get("expires").and_then(|v| v.as_str())
        {
            exp = e.to_string();
        }
        ("Activated".to_string(), exp)
    } else {
        ("Not yet activated".to_string(), String::new())
    };

    if json {
        println!(
            "{}",
            serde_json::to_string_pretty(&serde_json::json!({
                "license": masked,
                "machine": machine_short,
                "status": status,
                "expires": if expires.is_empty() { serde_json::Value::Null } else { serde_json::Value::String(expires.clone()) },
            }))?
        );
        return Ok(());
    }

    use crate::style;
    let status_colored = if status == "Activated" {
        style::green(&status)
    } else {
        style::dim(&status)
    };

    println!("  {} {masked}", style::label("License"));
    println!("  {} {machine_short}", style::label("Machine"));
    if !expires.is_empty() {
        println!("  {} {expires}", style::label("Expires"));
    }
    println!("  {} {status_colored}", style::label("Status"));

    Ok(())
}

pub async fn cmd_license_activate() -> Result<()> {
    let config_dir = config::config_dir();
    let config_path = config_dir.join("config.toml");

    let key = read_license_key(&config_path)
        .context("No license key in config. Run 'daemon8 setup' first.")?;

    eprintln!("Activating license {}...", mask_key(&key));

    match validate_key(&key).await {
        Ok(msg) => {
            eprintln!("{msg}");
            eprintln!("Machine bound successfully.");
        }
        Err(e) => {
            eprintln!("Activation failed: {e}");
            std::process::exit(1);
        }
    }

    Ok(())
}

fn decode_token_payload(token: &str) -> Option<serde_json::Value> {
    let parts: Vec<&str> = token.trim().splitn(2, '.').collect();
    if parts.len() != 2 {
        return None;
    }
    let bytes =
        base64::Engine::decode(&base64::engine::general_purpose::STANDARD, parts[0]).ok()?;
    serde_json::from_slice(&bytes).ok()
}

// ---------------------------------------------------------------------------
// Config helpers
// ---------------------------------------------------------------------------

fn read_config_value(config_path: &Path, section: &str, key: &str) -> Option<String> {
    let contents = std::fs::read_to_string(config_path).ok()?;
    let table: toml::Table = contents.parse().ok()?;
    table
        .get(section)?
        .as_table()?
        .get(key)?
        .as_str()
        .map(String::from)
}

fn write_config_value(config_path: &Path, section: &str, key: &str, value: &str) -> Result<()> {
    if let Some(parent) = config_path.parent() {
        std::fs::create_dir_all(parent)?;
    }

    let mut table: toml::Table = if config_path.exists() {
        let contents = std::fs::read_to_string(config_path)?;
        contents.parse().unwrap_or_default()
    } else {
        toml::Table::new()
    };

    let sect = table
        .entry(section)
        .or_insert_with(|| toml::Value::Table(toml::Table::new()))
        .as_table_mut()
        .context("section is not a table")?;
    sect.insert(key.to_string(), toml::Value::String(value.to_string()));

    std::fs::write(config_path, toml::to_string_pretty(&table)?)?;
    Ok(())
}

fn installed_license_path() -> Option<PathBuf> {
    std::env::current_exe()
        .ok()
        .and_then(|p| p.parent().map(|d| d.join("LICENSE")))
        .filter(|p| p.exists())
}

fn dirs_home() -> PathBuf {
    dirs::home_dir().unwrap_or_else(|| PathBuf::from("."))
}

fn home_dir_exists(relative: &str) -> bool {
    dirs_home().join(relative).exists()
}
