use std::path::PathBuf;
use std::time::Duration;

use serde::{Deserialize, Serialize};

// ---------------------------------------------------------------------------
// Config -- layered configuration loaded via figment
// ---------------------------------------------------------------------------

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Config {
    #[serde(default = "default_version")]
    pub version: u32,
    #[serde(default)]
    pub server: ServerConfig,
    #[serde(default)]
    pub storage: StorageConfig,
    #[serde(default)]
    pub browser: ChromeConfig,
    #[serde(default)]
    pub mcp: McpConfig,
    #[serde(default)]
    pub adb: AdbConfig,
    #[serde(default)]
    pub ingestion: IngestionConfig,
    #[serde(default)]
    pub logging: LoggingConfig,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ServerConfig {
    #[serde(default = "default_port")]
    pub port: u16,
    #[serde(default = "default_host")]
    pub host: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct StorageConfig {
    /// Empty string means "use platform default via directories crate".
    #[serde(default)]
    pub path: String,
    /// Retention period for observations. Supports "30s", "5m", "1h", "24h".
    #[serde(default = "default_retention")]
    pub retention: String,
    /// Retention period for screenshot files in temp dir. Default "30m".
    /// Set to "0" to disable screenshot cleanup.
    #[serde(default = "default_screenshot_retention")]
    pub screenshot_retention: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ChromeConfig {
    #[serde(default)]
    pub auto_connect: bool,
    #[serde(default = "default_chrome_endpoint")]
    pub endpoint: String,
    #[serde(default = "default_reconnect_interval")]
    pub reconnect_interval_secs: u64,
    #[serde(default = "default_max_reconnect")]
    pub max_reconnect_interval_secs: u64,
    #[serde(default)]
    pub path: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct McpConfig {
    #[serde(default = "default_true")]
    pub stdio: bool,
    #[serde(default)]
    pub http: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct IngestionConfig {
    #[serde(default)]
    pub udp: UdpConfig,
    #[serde(default)]
    pub unix: UnixConfig,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct UdpConfig {
    #[serde(default)]
    pub enabled: bool,
    #[serde(default = "default_udp_bind")]
    pub bind: String,
    #[serde(default = "default_max_packet")]
    pub max_packet: usize,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct UnixConfig {
    #[serde(default)]
    pub enabled: bool,
    #[serde(default)]
    pub path: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AdbConfig {
    #[serde(default = "default_true")]
    pub enabled: bool,
    #[serde(default = "default_adb_server")]
    pub server_addr: String,
    #[serde(default = "default_adb_scan_interval")]
    pub scan_interval_secs: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LoggingConfig {
    #[serde(default = "default_log_level")]
    pub level: String,
    /// Empty string means "use platform default via directories crate".
    #[serde(default)]
    pub file: String,
    #[serde(default = "default_true")]
    pub stderr: bool,
    #[serde(default = "default_max_log_files")]
    pub max_log_files: usize,
}

// ---------------------------------------------------------------------------
// Defaults
// ---------------------------------------------------------------------------

fn default_version() -> u32 {
    1
}
fn default_port() -> u16 {
    9077
}
fn default_host() -> String {
    "127.0.0.1".into()
}
fn default_retention() -> String {
    "1h".into()
}
fn default_screenshot_retention() -> String {
    "30m".into()
}
fn default_chrome_endpoint() -> String {
    "http://localhost:9222".into()
}
fn default_reconnect_interval() -> u64 {
    5
}
fn default_max_reconnect() -> u64 {
    30
}
fn default_true() -> bool {
    true
}
fn default_udp_bind() -> String {
    "127.0.0.1:9078".into()
}
fn default_max_packet() -> usize {
    65536
}
fn default_adb_server() -> String {
    "127.0.0.1:5037".into()
}
fn default_adb_scan_interval() -> u64 {
    10
}
fn default_log_level() -> String {
    "info".into()
}
fn default_max_log_files() -> usize {
    5
}

// ---------------------------------------------------------------------------
// Default impls
// ---------------------------------------------------------------------------

impl Default for Config {
    fn default() -> Self {
        Self {
            version: default_version(),
            server: ServerConfig::default(),
            storage: StorageConfig::default(),
            browser: ChromeConfig::default(),
            mcp: McpConfig::default(),
            adb: AdbConfig::default(),
            ingestion: IngestionConfig::default(),
            logging: LoggingConfig::default(),
        }
    }
}

impl Default for AdbConfig {
    fn default() -> Self {
        Self {
            enabled: default_true(),
            server_addr: default_adb_server(),
            scan_interval_secs: default_adb_scan_interval(),
        }
    }
}

impl Default for LoggingConfig {
    fn default() -> Self {
        Self {
            level: default_log_level(),
            file: String::new(),
            stderr: default_true(),
            max_log_files: default_max_log_files(),
        }
    }
}

impl Default for UdpConfig {
    fn default() -> Self {
        Self {
            enabled: false,
            bind: default_udp_bind(),
            max_packet: default_max_packet(),
        }
    }
}

impl Default for ServerConfig {
    fn default() -> Self {
        Self {
            port: default_port(),
            host: default_host(),
        }
    }
}

impl Default for StorageConfig {
    fn default() -> Self {
        Self {
            path: String::new(),
            retention: default_retention(),
            screenshot_retention: default_screenshot_retention(),
        }
    }
}

impl Default for ChromeConfig {
    fn default() -> Self {
        Self {
            auto_connect: false,
            endpoint: default_chrome_endpoint(),
            reconnect_interval_secs: default_reconnect_interval(),
            max_reconnect_interval_secs: default_max_reconnect(),
            path: String::new(),
        }
    }
}

impl Default for McpConfig {
    fn default() -> Self {
        Self {
            stdio: default_true(),
            http: false,
        }
    }
}

// ---------------------------------------------------------------------------
// Loading -- figment layered: defaults < config.toml < env vars
// ---------------------------------------------------------------------------

#[allow(clippy::result_large_err)]
pub fn load(config_path: Option<&str>) -> Result<Config, figment::Error> {
    use figment::Figment;
    use figment::providers::{Env, Format, Serialized, Toml};

    let mut figment = Figment::from(Serialized::defaults(Config::default()));

    // Config file: explicit CLI path, or platform-standard location
    let config_file = config_path.map(PathBuf::from).unwrap_or_else(|| {
        directories::ProjectDirs::from("dev", "daemon8", "daemon8")
            .map(|d| d.config_dir().join("config.toml"))
            .unwrap_or_else(|| PathBuf::from("config.toml"))
    });

    if config_file.exists() {
        tracing::debug!(?config_file, "loading config file");
        figment = figment.merge(Toml::file(&config_file));
    }

    // Environment variables use double-underscore for nesting:
    // DAEMON8_SERVER__PORT=9090, DAEMON8_CHROME__AUTO_CONNECT=true
    // Single underscores are preserved in field names (e.g., auto_connect).
    figment = figment.merge(Env::prefixed("DAEMON8_").split("__"));

    figment.extract()
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/// Parse a human-readable retention string into a Duration.
/// Supports: "30s", "5m", "1h", "24h".
pub fn parse_retention(s: &str) -> anyhow::Result<Duration> {
    let s = s.trim();
    if s.len() < 2 {
        anyhow::bail!("retention must be a number followed by s, m, or h (e.g., '1h'), got: '{s}'");
    }
    let (num, suffix) = s.split_at(s.len() - 1);
    let value: u64 = num
        .parse()
        .map_err(|_| anyhow::anyhow!("invalid retention number: '{num}' in '{s}'"))?;

    match suffix {
        "s" => Ok(Duration::from_secs(value)),
        "m" => Ok(Duration::from_secs(value * 60)),
        "h" => Ok(Duration::from_secs(value * 3600)),
        other => anyhow::bail!("unknown retention suffix: '{other}' (expected s, m, or h)"),
    }
}

/// Returns the platform `ProjectDirs` instance for daemon8, keyed on build profile.
///
/// Debug builds use the `daemon8-dev` app slug to isolate test/dev data from the
/// production daemon's store. Release builds use the stable `daemon8` slug.
fn project_dirs() -> Option<directories::ProjectDirs> {
    let app = if cfg!(debug_assertions) {
        "daemon8-dev"
    } else {
        "daemon8"
    };
    directories::ProjectDirs::from("dev", "daemon8", app)
}

/// Resolve the database file path. If the config value is empty, fall back
/// to the platform-standard data directory (e.g. ~/Library/Application Support
/// on macOS, ~/.local/share on Linux).
pub fn resolve_db_path(config_path: &str) -> PathBuf {
    if !config_path.is_empty() {
        return PathBuf::from(config_path);
    }

    project_dirs()
        .map(|d| d.data_dir().join("observations.db"))
        .unwrap_or_else(|| PathBuf::from("observations.db"))
}

/// Resolve the log directory. If the config value is empty, fall back
/// to the platform-standard data directory alongside the database.
pub fn resolve_log_dir(config_path: &str) -> PathBuf {
    if !config_path.is_empty() {
        return PathBuf::from(config_path);
    }

    project_dirs()
        .map(|d| d.data_dir().join("logs"))
        .unwrap_or_else(|| PathBuf::from("logs"))
}

pub fn config_dir() -> PathBuf {
    project_dirs()
        .map(|d| d.config_dir().to_path_buf())
        .unwrap_or_else(|| PathBuf::from("."))
}

/// Resolve the Unix socket path. If empty, default to /tmp/daemon8.sock.
pub fn resolve_unix_socket_path(config_path: &str) -> PathBuf {
    if !config_path.is_empty() {
        return PathBuf::from(config_path);
    }
    PathBuf::from("/tmp/daemon8.sock")
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parse_retention_variants() {
        assert_eq!(parse_retention("30s").unwrap(), Duration::from_secs(30));
        assert_eq!(parse_retention("5m").unwrap(), Duration::from_secs(300));
        assert_eq!(parse_retention("1h").unwrap(), Duration::from_secs(3600));
        assert_eq!(parse_retention("24h").unwrap(), Duration::from_secs(86400));
    }

    #[test]
    fn parse_retention_rejects_garbage() {
        assert!(parse_retention("garbage").is_err());
        assert!(parse_retention("").is_err());
        assert!(parse_retention("x").is_err());
    }

    #[test]
    fn resolve_db_path_explicit() {
        let p = resolve_db_path("/tmp/test.db");
        assert_eq!(p, PathBuf::from("/tmp/test.db"));
    }

    #[test]
    fn resolve_db_path_default() {
        let p = resolve_db_path("");
        assert!(p.to_string_lossy().contains("observations.db"));
    }

    #[test]
    fn resolve_db_path_default_uses_profile_tagged_slug() {
        let p = resolve_db_path("");
        let s = p.to_string_lossy();
        #[cfg(debug_assertions)]
        assert!(
            s.contains("daemon8-dev"),
            "debug build should use daemon8-dev slug, got {s}"
        );
        #[cfg(not(debug_assertions))]
        assert!(
            s.contains("daemon8") && !s.contains("daemon8-dev"),
            "release build should use daemon8 slug (no -dev suffix), got {s}"
        );
        assert!(s.contains("observations.db"));
    }

    #[test]
    fn default_config_is_sane() {
        let cfg = Config::default();
        assert_eq!(cfg.server.port, 9077);
        assert_eq!(cfg.server.host, "127.0.0.1");
        assert_eq!(cfg.storage.retention, "1h");
        assert!(cfg.mcp.stdio);
        assert!(!cfg.mcp.http);
    }
}
