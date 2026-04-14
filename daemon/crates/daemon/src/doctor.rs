use std::net::TcpListener;
use std::path::PathBuf;

use anyhow::Result;

use crate::config;

// ---------------------------------------------------------------------------
// daemon8 doctor -- diagnose common environment issues
// ---------------------------------------------------------------------------

struct Check {
    name: &'static str,
    result: CheckResult,
}

enum CheckResult {
    Ok,
    Fixed(String),
    Warn(String),
    Err(String),
}

impl Check {
    fn is_failure(&self) -> bool {
        matches!(self.result, CheckResult::Err(_))
    }
}

impl std::fmt::Display for Check {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match &self.result {
            CheckResult::Ok => write!(f, "[ok]     {}", self.name),
            CheckResult::Fixed(msg) => write!(f, "[fixed]  {} ({})", self.name, msg),
            CheckResult::Warn(msg) => write!(f, "[WARN]   {} ({})", self.name, msg),
            CheckResult::Err(msg) => write!(f, "[ERR]    {} ({})", self.name, msg),
        }
    }
}

pub fn cmd_doctor(fix: bool) -> Result<()> {
    let cfg = crate::config::load(None).unwrap_or_default();
    let config_path = cfg.config_dir.join("config.toml");

    let checks = vec![
        check_config_file(&config_path, fix),
        check_license_key(&cfg),
        check_machine_id(&config_path, fix),
        check_screenshot_dir(&cfg, fix),
        check_data_dir(&cfg),
        check_port(cfg.server.port),
        check_network(),
    ];

    let has_failure = checks.iter().any(|c| c.is_failure());
    let has_warning = checks.iter().any(|c| matches!(c.result, CheckResult::Warn(_)));

    for check in &checks {
        println!("{check}");
    }

    if has_failure {
        eprintln!("\ndoctor: errors found — run 'daemon8 doctor --fix' to repair");
        std::process::exit(1);
    } else if has_warning {
        eprintln!("\ndoctor: warnings found — run 'daemon8 doctor --fix' to resolve");
    } else {
        eprintln!("\ndoctor: all checks passed");
    }

    Ok(())
}

// ---------------------------------------------------------------------------
// Individual checks
// ---------------------------------------------------------------------------

fn check_config_file(config_path: &std::path::Path, fix: bool) -> Check {
    if config_path.exists() {
        return Check {
            name: "config file",
            result: CheckResult::Ok,
        };
    }

    if !fix {
        return Check {
            name: "config file",
            result: CheckResult::Warn("missing (run doctor --fix to create)".into()),
        };
    }

    // Create parent dir + empty default config
    if let Some(parent) = config_path.parent()
        && let Err(e) = std::fs::create_dir_all(parent)
    {
        return Check {
            name: "config file",
            result: CheckResult::Err(format!("could not create config dir: {e}")),
        };
    }

    let default_cfg = config::Config::default();
    match toml::to_string_pretty(&default_cfg) {
        Ok(content) => match std::fs::write(config_path, content) {
            Ok(()) => Check {
                name: "config file",
                result: CheckResult::Fixed("created with defaults".into()),
            },
            Err(e) => Check {
                name: "config file",
                result: CheckResult::Err(format!("write failed: {e}")),
            },
        },
        Err(e) => Check {
            name: "config file",
            result: CheckResult::Err(format!("serialize failed: {e}")),
        },
    }
}

fn check_license_key(config: &config::Config) -> Check {
    Check {
        name: "license key",
        result: if config.licensing.key.is_empty() {
            CheckResult::Warn("missing".into())
        } else {
            CheckResult::Ok
        },
    }
}

fn check_machine_id(config_path: &std::path::Path, fix: bool) -> Check {
    let id_present = config_path
        .exists()
        .then(|| {
            std::fs::read_to_string(config_path)
                .ok()
                .and_then(|c| c.parse::<toml::Table>().ok())
                .and_then(|t| {
                    t.get("machine_id")?
                        .as_str()
                        .filter(|v| !v.is_empty())
                        .map(|_| ())
                })
        })
        .flatten()
        .is_some();

    if id_present {
        return Check {
            name: "machine_id",
            result: CheckResult::Ok,
        };
    }

    if !fix {
        return Check {
            name: "machine_id",
            result: CheckResult::Warn("missing (run doctor --fix to repair)".into()),
        };
    }

    // Generate and write machine_id (same logic as setup.rs ensure_machine_id)
    let id = uuid::Uuid::new_v4().to_string();
    if let Some(parent) = config_path.parent() {
        let _ = std::fs::create_dir_all(parent);
    }

    let mut table: toml::Table = if config_path.exists() {
        std::fs::read_to_string(config_path)
            .ok()
            .and_then(|c| c.parse().ok())
            .unwrap_or_default()
    } else {
        toml::Table::new()
    };

    table.insert(
        "machine_id".to_string(),
        toml::Value::String(id.clone()),
    );

    match toml::to_string_pretty(&table)
        .map_err(|e| e.to_string())
        .and_then(|s| std::fs::write(config_path, s).map_err(|e| e.to_string()))
    {
        Ok(()) => Check {
            name: "machine_id",
            result: CheckResult::Fixed(format!("generated {}", &id[..8])),
        },
        Err(e) => Check {
            name: "machine_id",
            result: CheckResult::Err(format!("could not write: {e}")),
        },
    }
}

fn check_screenshot_dir(cfg: &config::Config, fix: bool) -> Check {
    let dir = resolve_screenshot_path_no_create(cfg);

    if dir.exists() {
        return match is_writable(&dir) {
            true => Check {
                name: "screenshot dir",
                result: CheckResult::Ok,
            },
            false => Check {
                name: "screenshot dir",
                result: CheckResult::Err(format!("not writable: {}", dir.display())),
            },
        };
    }

    if !fix {
        return Check {
            name: "screenshot dir",
            result: CheckResult::Warn(format!(
                "missing: {} (run doctor --fix to create)",
                dir.display()
            )),
        };
    }

    match std::fs::create_dir_all(&dir) {
        Ok(()) => Check {
            name: "screenshot dir",
            result: CheckResult::Fixed(format!("created {}", dir.display())),
        },
        Err(e) => Check {
            name: "screenshot dir",
            result: CheckResult::Err(format!("could not create: {e}")),
        },
    }
}

fn check_data_dir(cfg: &config::Config) -> Check {
    let db_path = config::resolve_db_path(&cfg.storage.path);
    let dir = db_path
        .parent()
        .map(|p| p.to_path_buf())
        .unwrap_or_else(|| PathBuf::from("."));

    if dir.exists() && is_writable(&dir) {
        return Check {
            name: "data dir",
            result: CheckResult::Ok,
        };
    }

    if !dir.exists() {
        return Check {
            name: "data dir",
            result: CheckResult::Warn(format!("missing: {}", dir.display())),
        };
    }

    Check {
        name: "data dir",
        result: CheckResult::Err(format!("not writable: {}", dir.display())),
    }
}

fn check_port(port: u16) -> Check {
    // Leak is intentional: doctor is a one-shot CLI command, runs once, exits.
    let name: &'static str = Box::leak(format!("port {port}").into_boxed_str());
    match TcpListener::bind(format!("127.0.0.1:{port}")) {
        Ok(_) => Check {
            name,
            result: CheckResult::Ok,
        },
        Err(_) => Check {
            name,
            result: CheckResult::Warn("in use (another daemon may be running)".into()),
        },
    }
}

fn check_network() -> Check {
    use std::net::{TcpStream, ToSocketAddrs};

    // Resolve daemon8.ai:443 and try a TCP connect with a short timeout.
    // This proves DNS + outbound connectivity without pulling in an HTTP client.
    let addr = match "daemon8.ai:443".to_socket_addrs() {
        Ok(mut addrs) => addrs.next(),
        Err(_) => None,
    };

    let reachable = addr.is_some_and(|a| {
        TcpStream::connect_timeout(&a, std::time::Duration::from_secs(3)).is_ok()
    });

    Check {
        name: "network reachable",
        result: if reachable {
            CheckResult::Ok
        } else {
            CheckResult::Warn("unreachable (license validation requires internet)".into())
        },
    }
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/// Same resolution as `config::resolve_screenshot_path` but without auto-creating
/// the directory -- we need to detect whether it exists for the check.
fn resolve_screenshot_path_no_create(cfg: &config::Config) -> PathBuf {
    if !cfg.storage.screenshot_path.is_empty() {
        let raw = &cfg.storage.screenshot_path;
        if let Some(rest) = raw.strip_prefix('~')
            && let Some(home) = dirs::home_dir()
        {
            return home.join(rest.strip_prefix('/').unwrap_or(rest));
        }
        return PathBuf::from(raw);
    }

    if !cfg.storage.path.is_empty() {
        let db = PathBuf::from(&cfg.storage.path);
        return db
            .parent()
            .map(|p| p.join("screenshots"))
            .unwrap_or_else(|| PathBuf::from("screenshots"));
    }

    directories::ProjectDirs::from("dev", "daemon8", if cfg!(debug_assertions) { "daemon8-dev" } else { "daemon8" })
        .map(|d| d.data_dir().join("screenshots"))
        .unwrap_or_else(|| PathBuf::from("screenshots"))
}

fn is_writable(dir: &std::path::Path) -> bool {
    let test_file = dir.join(".daemon8-doctor-probe");
    match std::fs::write(&test_file, b"probe") {
        Ok(()) => {
            let _ = std::fs::remove_file(&test_file);
            true
        }
        Err(_) => false,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn check_config_file_missing_no_fix() {
        let tmp = tempfile::tempdir().unwrap();
        let config_path = tmp.path().join("config.toml");

        let result = check_config_file(&config_path, false);
        assert!(
            matches!(result.result, CheckResult::Warn(_)),
            "missing config file with fix=false should return Warn"
        );
    }

    #[test]
    fn check_license_key_empty() {
        let cfg = config::Config {
            licensing: config::LicensingConfig {
                key: String::new(),
                ..Default::default()
            },
            ..Default::default()
        };
        let result = check_license_key(&cfg);
        assert!(
            matches!(result.result, CheckResult::Warn(_)),
            "empty license key should return Warn"
        );
    }

    #[test]
    fn check_license_key_present() {
        let cfg = config::Config {
            licensing: config::LicensingConfig {
                key: crate::license_key::TEST_PRO_KEY.to_string(),
                ..Default::default()
            },
            ..Default::default()
        };
        let result = check_license_key(&cfg);
        assert!(
            matches!(result.result, CheckResult::Ok),
            "non-empty license key should return Ok"
        );
    }

    #[test]
    fn check_machine_id_missing_no_fix() {
        let tmp = tempfile::tempdir().unwrap();
        let config_path = tmp.path().join("config.toml");
        // Write a config file with no machine_id
        std::fs::write(&config_path, "[server]\nport = 9077\n").unwrap();

        let result = check_machine_id(&config_path, false);
        assert!(
            matches!(result.result, CheckResult::Warn(_)),
            "missing machine_id with fix=false should return Warn"
        );
    }

    #[test]
    fn check_port_in_use() {
        let listener = std::net::TcpListener::bind("127.0.0.1:0").unwrap();
        let port = listener.local_addr().unwrap().port();

        let result = check_port(port);
        assert!(
            matches!(result.result, CheckResult::Warn(_)),
            "occupied port should return Warn"
        );
    }
}
