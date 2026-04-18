use std::path::{Path, PathBuf};
use std::str::FromStr;

use anyhow::{Context, Result};

use crate::config;

// `claude` and `gemini` install as `.cmd` shims on Windows, which `Command::new`
// does not auto-resolve the way cmd.exe does. Wrap through `cmd /C` so invocation
// matches what the user would type in a shell.
#[cfg(windows)]
fn shim_command(program: &str) -> std::process::Command {
    let mut cmd = std::process::Command::new("cmd");
    cmd.arg("/C").arg(program);
    cmd
}

#[cfg(not(windows))]
fn shim_command(program: &str) -> std::process::Command {
    std::process::Command::new(program)
}

// ---------------------------------------------------------------------------
// daemon8 setup -- interactive wizard
// ---------------------------------------------------------------------------

fn print_banner() {
    let bold = "\x1b[1m";
    let blue = "\x1b[34;1m";
    let reset = "\x1b[0m";
    eprintln!();
    eprintln!("  {bold}daemon{blue}8{reset}");
    eprintln!();
}

pub async fn cmd_setup(license_key: Option<String>) -> Result<()> {
    // cliclack::intro initializes VT processing on legacy cmd.exe; run it first
    // so the banner's ANSI escapes actually render as colors rather than raw text.
    cliclack::intro("Setup")?;
    print_banner();

    let cfg = crate::config::load(None).unwrap_or_default();
    let config_dir = &cfg.config_dir;
    let config_path = config_dir.join("config.toml");

    ensure_machine_id(&config_path)?;

    setup_license(&config_path, license_key).await?;

    setup_browser(&config_path)?;

    setup_mcp_configs()?;

    setup_service()?;

    run_health_check().await;

    setup_telemetry(&config_path)?;

    let screenshot_path = config::resolve_screenshot_path(
        &config::load(None).unwrap_or_default(),
    );
    eprintln!();
    eprintln!("  Screenshots: {}", screenshot_path.display());

    // Legal block
    eprintln!();
    eprintln!("  Daemon8 is written by Havy.tech LLC.");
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
        // Show tier/plan info
        let plan_label = if summary.tier == "pro" { "Pro" } else { "Free" };
        eprintln!("  Plan:          {plan_label}");

        // Only show multi-license context for Pro users with > 1 license
        if summary.tier == "pro" && summary.license_count > 1 {
            eprintln!(
                "  License:       {} of {} total",
                summary.license_index, summary.license_count
            );
        }

        eprintln!("  Dashboard:     https://daemon8.ai/dashboard");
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
// Step 0: Machine ID
// ---------------------------------------------------------------------------

/// Generates and persists a stable UUID v4 machine_id in config.toml.
/// Idempotent: if a machine_id already exists, it is left unchanged.
fn ensure_machine_id(config_path: &Path) -> Result<()> {
    if config_path.exists() {
        let contents = std::fs::read_to_string(config_path)?;
        let table: toml::Table = contents.parse().unwrap_or_default();
        if let Some(v) = table.get("machine_id").and_then(|v| v.as_str())
            && !v.is_empty()
        {
            return Ok(());
        }
    }

    let id = uuid::Uuid::new_v4().to_string();
    write_top_level_config_value(config_path, "machine_id", &id)?;
    tracing::debug!(machine_id = %id, "generated stable machine_id");
    Ok(())
}

/// Write a top-level key (not inside a [section]) to config.toml.
fn write_top_level_config_value(config_path: &Path, key: &str, value: &str) -> Result<()> {
    if let Some(parent) = config_path.parent() {
        std::fs::create_dir_all(parent)?;
    }

    let mut table: toml::Table = if config_path.exists() {
        let contents = std::fs::read_to_string(config_path)?;
        contents.parse().unwrap_or_default()
    } else {
        toml::Table::new()
    };

    table.insert(key.to_string(), toml::Value::String(value.to_string()));
    std::fs::write(config_path, toml::to_string_pretty(&table)?)?;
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
        let key = key.trim().to_string();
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
        let masked = mask_key_via_license(key);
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
            .placeholder("k_... or f_...")
            .validate(|input: &String| {
                // Windows paste can inject a trailing \r; validate against the
                // trimmed value so a legitimate 30-char key isn't rejected as 31.
                let trimmed = input.trim();
                if (trimmed.starts_with("k_") || trimmed.starts_with("f_"))
                    && trimmed.len() >= 26
                    && trimmed.len() <= 30
                {
                    Ok(())
                } else {
                    Err("License key must start with k_ (Pro) or f_ (Free) and be 26-30 characters")
                }
            })
            .interact()?;
        let key = key.trim().to_string();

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

fn mask_key_via_license(key: &str) -> String {
    crate::license_key::LicenseKey::from_str(key)
        .map(|k| k.masked())
        .unwrap_or_else(|_| format!("{}****", &key[..4.min(key.len())]))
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
    let cfg = crate::config::load(None).unwrap_or_default();
    let machine = crate::license::machine_id_public();
    let body = crate::license::build_verify_body(key, &machine, &cfg.machine_id, false, None, None);

    let client = reqwest::Client::builder()
        .timeout(std::time::Duration::from_secs(10))
        .build()?;

    let resp = client
        .post(&cfg.licensing.server_url)
        .json(&body)
        .send()
        .await
        .context("could not reach license server")?;

    match resp.status().as_u16() {
        200 => {
            let token = resp.text().await?;
            let cache_path = cfg.config_dir.join("token.cache");
            if let Err(e) = std::fs::write(&cache_path, &token) {
                tracing::warn!("failed to cache license token: {e}");
                eprintln!("Warning: could not cache license token ({e}). The daemon will re-verify on next start.");
            }
            Ok("License valid".to_string())
        }
        401 => anyhow::bail!(
            "license key not recognized -- check your key at https://daemon8.ai/dashboard"
        ),
        402 => anyhow::bail!("subscription expired -- renew at https://daemon8.ai/dashboard"),
        403 => {
            anyhow::bail!("license validation failed -- contact support at daemon8.ai/dashboard")
        }
        status => anyhow::bail!("server returned HTTP {status}"),
    }
}

struct AccountSummary {
    tier: String,
    license_count: u32,
    license_index: u32,
}

async fn fetch_account_summary(key: &str) -> Option<AccountSummary> {
    let cfg = crate::config::load(None).unwrap_or_default();
    let url_str = cfg.licensing.server_url.clone();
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
        tier: v["tier"].as_str().unwrap_or("free").to_string(),
        license_count: v["license_count"].as_u64().unwrap_or(1) as u32,
        license_index: v["license_index"].as_u64().unwrap_or(1) as u32,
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

    // All four tools resolve their global config via `os.homedir()` without
    // platform branching (verified against current docs and source):
    //   - Claude Code: ~/.claude.json
    //   - Cursor:      ~/.cursor/mcp.json
    //   - Windsurf:    ~/.codeium/windsurf/mcp_config.json
    //   - Gemini CLI:  ~/.gemini/settings.json
    // On Windows these resolve under %USERPROFILE%; Path::join normalizes
    // the forward-slash separators. No %APPDATA%/%LOCALAPPDATA% variants exist.
    let checks: &[(&str, &str, &str)] = &[
        ("Claude Code", ".claude.json", ".claude"),
        ("Cursor", ".cursor/mcp.json", ".cursor"),
        (
            "Windsurf",
            ".codeium/windsurf/mcp_config.json",
            ".codeium/windsurf",
        ),
        ("Gemini", ".gemini/settings.json", ".gemini"),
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

    let port = crate::config::load(None).unwrap_or_default().server.port;

    // Claude Code's restricted PATH won't resolve bare "daemon8"; use the absolute path.
    let binary_path =
        std::env::current_exe().unwrap_or_else(|_| std::path::PathBuf::from("daemon8"));

    let mcp_url = format!("http://localhost:{port}/mcp");
    // Gemini CLI uses "httpUrl" for streamable HTTP; other tools use type/url.
    let daemon8_entry = if tool_name == "Gemini" {
        serde_json::json!({ "httpUrl": mcp_url })
    } else {
        serde_json::json!({ "type": "http", "url": mcp_url })
    };

    let channel_entry = serde_json::json!({
        "command": binary_path.to_string_lossy(),
        "args": ["channel"]
    });

    let include_channel = tool_name == "Claude Code";

    // For Gemini, prefer the official CLI which writes to the user-scope settings.json.
    if tool_name == "Gemini" {
        let ok = shim_command("gemini")
            .args(["mcp", "add", "daemon8", &mcp_url, "--transport", "http", "--scope", "user"])
            .status()
            .map(|s| s.success())
            .unwrap_or(false);
        if ok {
            return Ok(());
        }
        // Fall through to manual JSON patch.
    }

    // For Claude Code, prefer the official CLI interface which safely patches the JSON.
    if tool_name == "Claude Code" {
        let http_ok = shim_command("claude")
            .args([
                "mcp",
                "add",
                "--scope",
                "user",
                "--transport",
                "http",
                "daemon8",
                &mcp_url,
            ])
            .status()
            .map(|s| s.success())
            .unwrap_or(false);

        if http_ok {
            // Also add the stdio channel sidecar.
            let _ = shim_command("claude")
                .args([
                    "mcp",
                    "add",
                    "--scope",
                    "user",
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
        let port = crate::config::load(None).unwrap_or_default().server.port;
        let addr: std::net::SocketAddr = format!("127.0.0.1:{port}").parse().unwrap();
        let running =
            std::net::TcpStream::connect_timeout(&addr, std::time::Duration::from_secs(1)).is_ok();

        let binary_stale = service_binary_stale();

        if running && !binary_stale {
            cliclack::log::info("System service: running")?;
            return Ok(());
        }

        let reason = if binary_stale && !running {
            "System service is registered but the binary path has changed and it is not running. Re-register?"
        } else if binary_stale {
            "System service is running but points to a different binary. Re-register?"
        } else {
            "System service is registered but not running. Repair?"
        };

        let repair: bool = cliclack::confirm(reason)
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

/// Check whether the registered service points to a different binary than
/// the one currently executing. Returns false if we can't determine the
/// answer (safe default: don't prompt for repair).
fn service_binary_stale() -> bool {
    let current = match std::env::current_exe().and_then(|p| p.canonicalize()) {
        Ok(p) => p,
        Err(_) => return false,
    };

    #[cfg(target_os = "macos")]
    {
        let plist = dirs_home().join("Library/LaunchAgents/dev.daemon8.daemon.plist");
        if let Ok(contents) = std::fs::read_to_string(&plist) {
            // Extract the first <string> after ProgramArguments <array> -- that's the binary path.
            // Simple text scan; plist XML is predictable from our own writer.
            if let Some(start) = contents.find("<key>ProgramArguments</key>") {
                let rest = &contents[start..];
                if let Some(s) = rest.find("<string>") {
                    let after = &rest[s + 8..];
                    if let Some(e) = after.find("</string>") {
                        let registered = &after[..e];
                        let registered_path = std::path::Path::new(registered);
                        if let Ok(canonical) = registered_path.canonicalize() {
                            return canonical != current;
                        }
                        // If registered path doesn't exist on disk, it's stale.
                        return !registered_path.exists();
                    }
                }
            }
        }
    }

    #[cfg(target_os = "linux")]
    {
        let unit = dirs_home().join(".config/systemd/user/daemon8.service");
        if let Ok(contents) = std::fs::read_to_string(&unit) {
            for line in contents.lines() {
                if let Some(exec) = line.strip_prefix("ExecStart=") {
                    let binary = exec.split_whitespace().next().unwrap_or("");
                    let registered_path = std::path::Path::new(binary);
                    if let Ok(canonical) = registered_path.canonicalize() {
                        return canonical != current;
                    }
                    return !registered_path.exists();
                }
            }
        }
    }

    #[cfg(windows)]
    {
        // Ask Task Scheduler for the task XML; parse out the Exec/Command path
        // and compare with the running binary. If the task isn't registered at
        // all we treat it as stale so the repair prompt fires.
        let output = std::process::Command::new("schtasks")
            .args(["/Query", "/TN", "Daemon8", "/XML"])
            .output();
        let Ok(output) = output else { return false };
        if !output.status.success() {
            return true;
        }
        let xml = String::from_utf8_lossy(&output.stdout);
        if let Some(start) = xml.find("<Command>")
            && let Some(end) = xml[start + 9..].find("</Command>")
        {
            let registered = xml[start + 9..start + 9 + end].trim();
            let registered_path = std::path::Path::new(registered);
            if let Ok(canonical) = registered_path.canonicalize() {
                return canonical != current;
            }
            return !registered_path.exists();
        }
    }

    false
}

// ---------------------------------------------------------------------------
// Step 6: Telemetry opt-in
// ---------------------------------------------------------------------------

fn setup_telemetry(config_path: &Path) -> Result<()> {
    let current = read_config_bool(config_path, "telemetry", "extended");
    let current_display = match current {
        Some(true) => " (current: yes)",
        Some(false) => " (current: no)",
        None => "",
    };

    cliclack::log::info(
        "Daemon8 collects anonymous analytics on every 8-hour verify ping:\n\
         \x20 OS, environment, daemon version, machine ID"
            .to_string(),
    )?;

    let prompt_text = format!(
        "Share extended usage data (tool call counts, active sources, \
         approximate location from IP)?{current_display}"
    );

    let enable: bool = cliclack::confirm(prompt_text)
        .initial_value(current.unwrap_or(false))
        .interact()?;

    write_config_bool(config_path, "telemetry", "extended", enable)?;

    if enable {
        cliclack::log::success("Extended telemetry enabled")?;
    } else {
        cliclack::log::info("Extended telemetry disabled")?;
    }

    Ok(())
}

// ---------------------------------------------------------------------------
// Step 5: Health check
// ---------------------------------------------------------------------------

async fn run_health_check() {
    let port = crate::config::load(None).unwrap_or_default().server.port;
    let spinner = cliclack::spinner();
    spinner.start("Verifying daemon is running...");

    for attempt in 1..=8u8 {
        tokio::time::sleep(std::time::Duration::from_millis(750)).await;
        if let Ok(resp) = reqwest::get(format!("http://127.0.0.1:{port}/health")).await
            && resp.status().is_success()
        {
            spinner.stop(format!("Daemon8 is running on port {port}"));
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
    let cfg = crate::config::load(None).unwrap_or_default();
    let config_dir = &cfg.config_dir;
    let config_path = config_dir.join("config.toml");

    let key = read_license_key(&config_path).unwrap_or_else(|| "(not configured)".to_string());
    let masked = if key.starts_with("k_") {
        mask_key_via_license(&key)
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
    let cfg = crate::config::load(None).unwrap_or_default();
    let config_dir = &cfg.config_dir;
    let config_path = config_dir.join("config.toml");

    let key = read_license_key(&config_path)
        .context("No license key in config. Run 'daemon8 setup' first.")?;

    eprintln!("Activating license {}...", mask_key_via_license(&key));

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
    write_config_toml_value(
        config_path,
        section,
        key,
        toml::Value::String(value.to_string()),
    )
}

fn write_config_bool(config_path: &Path, section: &str, key: &str, value: bool) -> Result<()> {
    write_config_toml_value(config_path, section, key, toml::Value::Boolean(value))
}

fn read_config_bool(config_path: &Path, section: &str, key: &str) -> Option<bool> {
    let contents = std::fs::read_to_string(config_path).ok()?;
    let table: toml::Table = contents.parse().ok()?;
    table.get(section)?.as_table()?.get(key)?.as_bool()
}

fn write_config_toml_value(
    config_path: &Path,
    section: &str,
    key: &str,
    value: toml::Value,
) -> Result<()> {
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
    sect.insert(key.to_string(), value);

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

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn ensure_machine_id_is_idempotent() {
        let tmp = tempfile::tempdir().unwrap();
        let config_path = tmp.path().join("config.toml");

        ensure_machine_id(&config_path).unwrap();
        let contents_1 = std::fs::read_to_string(&config_path).unwrap();
        let table_1: toml::Table = contents_1.parse().unwrap();
        let id_1 = table_1["machine_id"].as_str().unwrap().to_string();

        // Second call should not change the ID
        ensure_machine_id(&config_path).unwrap();
        let contents_2 = std::fs::read_to_string(&config_path).unwrap();
        let table_2: toml::Table = contents_2.parse().unwrap();
        let id_2 = table_2["machine_id"].as_str().unwrap().to_string();

        assert_eq!(id_1, id_2, "machine_id must be stable across calls");
        // Verify it looks like a UUID
        assert!(uuid::Uuid::parse_str(&id_1).is_ok(), "should be a valid UUID");
    }

    #[test]
    fn write_top_level_config_value_persists() {
        let tmp = tempfile::tempdir().unwrap();
        let config_path = tmp.path().join("config.toml");

        write_top_level_config_value(&config_path, "alpha", "one").unwrap();
        write_top_level_config_value(&config_path, "beta", "two").unwrap();

        let contents = std::fs::read_to_string(&config_path).unwrap();
        let table: toml::Table = contents.parse().unwrap();

        assert_eq!(table["alpha"].as_str(), Some("one"));
        assert_eq!(table["beta"].as_str(), Some("two"));
    }

    #[test]
    fn write_config_value_creates_section() {
        let tmp = tempfile::tempdir().unwrap();
        let config_path = tmp.path().join("config.toml");

        write_config_value(&config_path, "browser", "path", "/usr/bin/chrome").unwrap();
        write_config_value(&config_path, "browser", "auto", "true").unwrap();

        let contents = std::fs::read_to_string(&config_path).unwrap();
        let table: toml::Table = contents.parse().unwrap();
        let browser = table["browser"].as_table().unwrap();

        assert_eq!(browser["path"].as_str(), Some("/usr/bin/chrome"));
        assert_eq!(browser["auto"].as_str(), Some("true"));
    }

    #[test]
    fn read_config_value_returns_none_for_missing() {
        let tmp = tempfile::tempdir().unwrap();
        let config_path = tmp.path().join("config.toml");
        std::fs::write(&config_path, "[server]\nport = 9077\n").unwrap();

        assert!(read_config_value(&config_path, "browser", "path").is_none());
        assert!(read_config_value(&config_path, "server", "host").is_none());
    }

    #[test]
    fn read_license_key_from_toml() {
        let tmp = tempfile::tempdir().unwrap();
        let config_path = tmp.path().join("config.toml");

        write_license_key(&config_path, crate::license_key::TEST_PRO_KEY).unwrap();

        let key = read_license_key(&config_path);
        assert_eq!(key.as_deref(), Some(crate::license_key::TEST_PRO_KEY));
    }

    #[test]
    fn mask_key_via_license_produces_canonical_form() {
        let masked = mask_key_via_license(crate::license_key::TEST_PRO_KEY);
        assert_eq!(masked, "k_te****");
    }
}
