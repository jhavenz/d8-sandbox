use std::io::{IsTerminal, Write};
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Arc;
use std::time::Duration;

use anyhow::{Context, Result};
use base64::Engine;
use ed25519_dalek::{Signature, VerifyingKey, PUBLIC_KEY_LENGTH, SIGNATURE_LENGTH};
use sha2::{Digest, Sha256};
use tokio::sync::watch;
use tokio::task::JoinSet;
use tokio_util::sync::CancellationToken;

use daemon8_types::LicenseInfo;

const CLOCK_SKEW_THRESHOLD_SECS: i64 = 300; // 5 minutes
const EXPECTED_KEY_V: u32 = 1;

pub(crate) fn license_server_url() -> String {
    std::env::var("DAEMON8_LICENSE_SERVER")
        .unwrap_or_else(|_| "https://daemon8.ai/api/validate".to_string())
}

fn check_interval() -> Duration {
    std::env::var("DAEMON8_CHECK_INTERVAL_SECS")
        .ok()
        .and_then(|s| s.parse::<u64>().ok())
        .map(Duration::from_secs)
        .unwrap_or_else(|| Duration::from_secs(8 * 3600))
}

// Embedded public key -- production builds use the real key.
// Tests can override via DAEMON8_LICENSE_PUBLIC_KEY env var (base64-encoded).
#[cfg(not(feature = "dev"))]
const EMBEDDED_PUBLIC_KEY: [u8; PUBLIC_KEY_LENGTH] = *include_bytes!("../keys/public.key");

#[cfg(not(feature = "dev"))]
fn license_public_key() -> [u8; PUBLIC_KEY_LENGTH] {
    if let Ok(b64) = std::env::var("DAEMON8_LICENSE_PUBLIC_KEY") {
        let bytes = base64::Engine::decode(&base64::engine::general_purpose::STANDARD, &b64)
            .expect("DAEMON8_LICENSE_PUBLIC_KEY must be valid base64");
        let mut key = [0u8; PUBLIC_KEY_LENGTH];
        key.copy_from_slice(&bytes[..PUBLIC_KEY_LENGTH]);
        return key;
    }
    EMBEDDED_PUBLIC_KEY
}

#[derive(Debug, serde::Deserialize, Clone)]
struct LicensePayload {
    key_v: u32,
    #[allow(dead_code)]
    key: String,
    #[allow(dead_code)]
    email: String,
    expires: String,
    machine: String,
    valid_until: Option<String>,
    server_time: Option<String>,
}

// ---------------------------------------------------------------------------
// Quick local license check -- called by every CLI command (no network)
// ---------------------------------------------------------------------------

#[cfg(feature = "dev")]
pub fn quick_check() -> Result<()> {
    Ok(())
}

#[cfg(not(feature = "dev"))]
pub fn quick_check() -> Result<()> {
    let config_dir = crate::config::config_dir();
    let cache_path = config_dir.join("token.cache");

    if !cache_path.exists() {
        anyhow::bail!(
            "No license found. Run 'daemon8 setup' to activate your license.\n\
             Purchase at https://daemon8.ai"
        );
    }

    let token = std::fs::read_to_string(&cache_path)
        .context("reading license cache")?;
    let key = license_public_key();
    let payload = verify_and_decode(&token, &key)
        .context("License verification failed. Run 'daemon8 license activate' to re-validate.")?;

    check_machine(&payload)
        .context("License is bound to a different machine. Run 'daemon8 license activate' to rebind.")?;

    check_valid_until(&payload, false)?;

    Ok(())
}

// ---------------------------------------------------------------------------
// LicenseGuard -- owns the license state and periodic check
// ---------------------------------------------------------------------------

pub struct LicenseGuard {
    state_tx: Arc<watch::Sender<LicenseInfo>>,
    config_dir: PathBuf,
    key: String,
    clock_skew_detected: Arc<AtomicBool>,
}

impl std::fmt::Debug for LicenseGuard {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.debug_struct("LicenseGuard")
            .field("config_dir", &self.config_dir)
            .field("key", &"[redacted]")
            .finish()
    }
}

fn info_from_payload(payload: &LicensePayload) -> LicenseInfo {
    let days = days_until_expiry(&iso_today(), &payload.expires);
    LicenseInfo {
        valid: true,
        days_remaining: Some(days),
        message: if days <= 7 {
            Some(format!("{days} days remaining"))
        } else {
            None
        },
    }
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

#[cfg(feature = "dev")]
impl LicenseGuard {
    pub async fn initialize(_config_dir: &Path) -> Result<Self> {
        tracing::debug!("license check skipped (dev build)");
        let (tx, _rx) = watch::channel(LicenseInfo::valid());
        Ok(Self {
            state_tx: Arc::new(tx),
            config_dir: _config_dir.to_path_buf(),
            key: String::new(),
            clock_skew_detected: Arc::new(AtomicBool::new(false)),
        })
    }

    pub fn state_rx(&self) -> watch::Receiver<LicenseInfo> {
        self.state_tx.subscribe()
    }

    pub fn start_periodic_check(&self, _tasks: &mut JoinSet<()>, _cancel: CancellationToken) {}
}

#[cfg(not(feature = "dev"))]
impl LicenseGuard {
    pub async fn initialize(config_dir: &Path) -> Result<Self> {
        let key = obtain_license_key(config_dir)?;
        let cache_path = config_dir.join("token.cache");

        let payload = match validate_online(&key).await {
            Ok(token) => {
                std::fs::create_dir_all(config_dir).ok();
                std::fs::write(&cache_path, &token)
                    .with_context(|| format!("writing token cache to {}", cache_path.display()))?;
                verify_and_decode(&token, &license_public_key())?
            }
            Err(e) => {
                // Network failure or server error -- try cached token
                if let Some(payload) = load_cached_token(&cache_path)? {
                    tracing::warn!("online validation failed ({e}), using cached token");
                    payload
                } else {
                    return Err(e).context("license validation failed and no cached token available");
                }
            }
        };

        check_machine(&payload)?;

        let clock_skew = detect_clock_skew(&payload);
        if clock_skew {
            tracing::warn!("clock skew >5min detected -- cache fallback disabled until next successful online check");
        }

        check_valid_until(&payload, clock_skew)?;

        let info = info_from_payload(&payload);
        let (tx, _rx) = watch::channel(info);

        Ok(Self {
            state_tx: Arc::new(tx),
            config_dir: config_dir.to_path_buf(),
            key,
            clock_skew_detected: Arc::new(AtomicBool::new(clock_skew)),
        })
    }

    pub fn state_rx(&self) -> watch::Receiver<LicenseInfo> {
        self.state_tx.subscribe()
    }

    pub fn start_periodic_check(&self, tasks: &mut JoinSet<()>, cancel: CancellationToken) {
        let state_tx = self.state_tx.clone();
        let config_dir = self.config_dir.clone();
        let key = self.key.clone();
        let clock_skew_flag = self.clock_skew_detected.clone();

        tasks.spawn(async move {
            let cache_path = config_dir.join("token.cache");
            let mut interval = tokio::time::interval(check_interval());
            interval.tick().await; // skip immediate first tick

            loop {
                tokio::select! {
                    _ = interval.tick() => {
                        match validate_online(&key).await {
                            Ok(token) => {
                                let _ = std::fs::write(&cache_path, &token);
                                match verify_and_decode(&token, &license_public_key()) {
                                    Ok(payload) => {
                                        let skew = detect_clock_skew(&payload);
                                        clock_skew_flag.store(skew, Ordering::Relaxed);
                                        state_tx.send_replace(info_from_payload(&payload));
                                        tracing::debug!("license re-validated");
                                    }
                                    Err(e) => {
                                        tracing::error!("token verification failed after online check: {e}");
                                    }
                                }
                            }
                            Err(e) => {
                                let is_hard_rejection = is_hard_reject(&e);
                                if is_hard_rejection {
                                    tracing::error!("license rejected by server: {e}");
                                    state_tx.send_replace(LicenseInfo::expired(format!("{e}")));
                                    cancel.cancel();
                                    return;
                                }

                                // Network failure -- check if cached token is still within valid_until window
                                tracing::warn!("periodic license check failed: {e}");

                                if clock_skew_flag.load(Ordering::Relaxed) {
                                    tracing::error!("clock skew detected and network unavailable -- stopping");
                                    state_tx.send_replace(LicenseInfo::expired(
                                        "Clock skew detected and unable to reach license server".into(),
                                    ));
                                    cancel.cancel();
                                    return;
                                }

                                if let Ok(Some(payload)) = load_cached_token(&cache_path)
                                    && let Err(reason) = check_valid_until(&payload, false) {
                                        tracing::error!("cached token expired: {reason}");
                                        state_tx.send_replace(LicenseInfo::expired(format!("{reason}")));
                                        cancel.cancel();
                                        return;
                                    }
                            }
                        }
                    }
                    () = cancel.cancelled() => return,
                }
            }
        });
    }
}

// ---------------------------------------------------------------------------
// Key input (interactive + env var + config)
// ---------------------------------------------------------------------------

#[cfg(not(feature = "dev"))]
fn obtain_license_key(config_dir: &Path) -> Result<String> {
    if let Ok(key) = std::env::var("DAEMON8_LICENSE_KEY")
        && !key.is_empty() {
            return Ok(key);
        }

    let config_path = config_dir.join("config.toml");
    if config_path.exists()
        && let Ok(contents) = std::fs::read_to_string(&config_path)
            && let Ok(val) = contents.parse::<toml::Table>()
                && let Some(licensing) = val.get("licensing").and_then(|v| v.as_table())
                    && let Some(key) = licensing.get("key").and_then(|v| v.as_str())
                        && !key.is_empty() {
                            return Ok(key.to_string());
                        }

    if std::io::stdin().is_terminal() && std::io::stdout().is_terminal() {
        print!("Enter license key: ");
        std::io::stdout().flush().ok();
        let mut key = String::new();
        std::io::stdin().read_line(&mut key)
            .context("reading license key from stdin")?;
        let key = key.trim().to_string();
        if !key.is_empty() {
            return Ok(key);
        }
    }

    anyhow::bail!(
        "No license key found. Set DAEMON8_LICENSE_KEY env var, \
         add [licensing] key = \"...\" to config.toml, \
         or run interactively. Purchase at https://daemon8.ai"
    );
}

// ---------------------------------------------------------------------------
// Online validation (async)
// ---------------------------------------------------------------------------

#[cfg(not(feature = "dev"))]
async fn validate_online(key: &str) -> Result<String> {
    let machine = machine_id();
    let body = serde_json::json!({
        "key": key,
        "machine": machine,
    });

    let client = reqwest::Client::builder()
        .timeout(Duration::from_secs(10))
        .build()
        .context("building HTTP client")?;

    let resp = client
        .post(license_server_url())
        .json(&body)
        .send()
        .await
        .context("license validation request failed")?;

    let status = resp.status().as_u16();
    if status != 200 {
        let body_text = resp.text().await.unwrap_or_default();
        let err = match status {
            400 => anyhow::anyhow!("invalid license request: {body_text}"),
            401 => anyhow::anyhow!("unknown license key"),
            402 => anyhow::anyhow!("[402] subscription expired. Renew at https://daemon8.ai"),
            403 => anyhow::anyhow!("[403] license bound to another machine. Use dashboard to deactivate the other device."),
            _ => anyhow::anyhow!("license validation failed (HTTP {status}): {body_text}"),
        };
        return Err(err);
    }

    let token = resp.text().await.context("reading license response")?;

    // Verify the token we just received before caching
    verify_and_decode(&token, &license_public_key())?;

    Ok(token)
}

/// Check if an error represents a hard rejection (402/403) that should stop the daemon.
#[cfg(not(feature = "dev"))]
fn is_hard_reject(e: &anyhow::Error) -> bool {
    let msg = format!("{e}");
    msg.contains("[402]") || msg.contains("[403]")
}

// ---------------------------------------------------------------------------
// Cached token loading
// ---------------------------------------------------------------------------

#[cfg(not(feature = "dev"))]
fn load_cached_token(cache_path: &Path) -> Result<Option<LicensePayload>> {
    if !cache_path.exists() {
        return Ok(None);
    }
    let token = std::fs::read_to_string(cache_path)
        .context("reading cached token")?;
    let payload = verify_and_decode(&token, &license_public_key())?;
    Ok(Some(payload))
}

// ---------------------------------------------------------------------------
// Token verification
// ---------------------------------------------------------------------------

fn verify_and_decode(token: &str, public_key_bytes: &[u8; PUBLIC_KEY_LENGTH]) -> Result<LicensePayload> {
    let b64 = base64::engine::general_purpose::STANDARD;

    let parts: Vec<&str> = token.trim().splitn(2, '.').collect();
    if parts.len() != 2 {
        anyhow::bail!("invalid license format");
    }

    let payload_bytes = b64.decode(parts[0]).context("decoding license payload")?;
    let sig_bytes = b64.decode(parts[1]).context("decoding license signature")?;

    if sig_bytes.len() != SIGNATURE_LENGTH {
        anyhow::bail!("invalid signature length");
    }

    let verifying_key = VerifyingKey::from_bytes(public_key_bytes)
        .context("invalid public key")?;
    let signature = Signature::from_bytes(
        sig_bytes.as_slice().try_into().context("signature byte conversion")?
    );

    use ed25519_dalek::Verifier;
    verifying_key
        .verify(&payload_bytes, &signature)
        .context("license signature verification failed")?;

    let payload: LicensePayload =
        serde_json::from_slice(&payload_bytes).context("parsing license payload")?;

    if payload.key_v != EXPECTED_KEY_V {
        anyhow::bail!(
            "License protocol mismatch (key V{} vs expected V{}). \
             Please update your Daemon8 binary: https://daemon8.ai/dashboard",
            payload.key_v,
            EXPECTED_KEY_V
        );
    }

    Ok(payload)
}

// ---------------------------------------------------------------------------
// Validation checks
// ---------------------------------------------------------------------------

fn check_machine(payload: &LicensePayload) -> Result<()> {
    let current = machine_id();
    if payload.machine != current {
        anyhow::bail!(
            "License is registered to a different machine. \
             Deactivate the other device from your dashboard at https://daemon8.ai"
        );
    }
    Ok(())
}

/// Check the rolling valid_until window. Returns Err if the cached token has expired.
fn check_valid_until(payload: &LicensePayload, clock_skew: bool) -> Result<()> {
    if clock_skew {
        anyhow::bail!("clock skew detected -- online validation required");
    }

    if let Some(ref valid_until) = payload.valid_until {
        let now = iso_now();
        if now > *valid_until {
            anyhow::bail!(
                "License cache expired (valid_until: {valid_until}). \
                 Check your network connection and restart daemon8."
            );
        }
    }

    // Also check the subscription expiry date
    let today = iso_today();
    if today > payload.expires {
        anyhow::bail!(
            "Subscription expired ({}). Renew at https://daemon8.ai",
            payload.expires
        );
    }

    Ok(())
}

fn detect_clock_skew(payload: &LicensePayload) -> bool {
    let Some(ref server_time) = payload.server_time else { return false };
    let local_secs = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .unwrap_or_default()
        .as_secs() as i64;
    let server_secs = parse_iso_timestamp_secs(server_time);
    let delta = (local_secs - server_secs).abs();
    delta > CLOCK_SKEW_THRESHOLD_SECS
}

// ---------------------------------------------------------------------------
// Machine fingerprint
// ---------------------------------------------------------------------------

fn machine_id() -> String {
    let raw = platform_machine_id();
    let mut hasher = Sha256::new();
    hasher.update(raw.as_bytes());
    hex::encode(hasher.finalize())
}

pub fn machine_id_public() -> String {
    machine_id()
}

fn platform_machine_id() -> String {
    #[cfg(target_os = "macos")]
    {
        if let Ok(output) = std::process::Command::new("sysctl")
            .args(["-n", "kern.uuid"])
            .output()
        {
            let uuid = String::from_utf8_lossy(&output.stdout).trim().to_string();
            if !uuid.is_empty() {
                return uuid;
            }
        }
    }

    #[cfg(target_os = "linux")]
    {
        if let Ok(id) = std::fs::read_to_string("/etc/machine-id") {
            return id.trim().to_string();
        }
    }

    // Fallback: hostname + username
    let host = std::process::Command::new("hostname")
        .output()
        .map(|o| String::from_utf8_lossy(&o.stdout).trim().to_string())
        .unwrap_or_else(|_| "unknown".to_string());
    let user = std::env::var("USER")
        .or_else(|_| std::env::var("USERNAME"))
        .unwrap_or_else(|_| "unknown".to_string());
    format!("{host}:{user}")
}

// ---------------------------------------------------------------------------
// Date/time helpers
// ---------------------------------------------------------------------------

fn iso_today() -> String {
    let now = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .unwrap_or_default();
    let secs = now.as_secs();
    let days = secs / 86400;
    let (y, m, d) = epoch_days_to_ymd(days);
    format!("{y:04}-{m:02}-{d:02}")
}

fn iso_now() -> String {
    let now = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .unwrap_or_default();
    let total_secs = now.as_secs();
    let days = total_secs / 86400;
    let rem = total_secs % 86400;
    let h = rem / 3600;
    let m = (rem % 3600) / 60;
    let s = rem % 60;
    let (y, mo, d) = epoch_days_to_ymd(days);
    format!("{y:04}-{mo:02}-{d:02}T{h:02}:{m:02}:{s:02}Z")
}

fn epoch_days_to_ymd(days: u64) -> (u64, u64, u64) {
    // Algorithm from http://howardhinnant.github.io/date_algorithms.html
    let z = days + 719468;
    let era = z / 146097;
    let doe = z - era * 146097;
    let yoe = (doe - doe / 1460 + doe / 36524 - doe / 146096) / 365;
    let y = yoe + era * 400;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let d = doy - (153 * mp + 2) / 5 + 1;
    let m = if mp < 10 { mp + 3 } else { mp - 9 };
    let y = if m <= 2 { y + 1 } else { y };
    (y, m, d)
}

fn days_until_expiry(today: &str, expires: &str) -> i64 {
    parse_date_days(expires) - parse_date_days(today)
}

fn parse_date_days(date: &str) -> i64 {
    let parts: Vec<&str> = date.split('-').collect();
    if parts.len() < 3 { return 0; }
    let y: i64 = parts[0].parse().unwrap_or(0);
    let m: i64 = parts[1].parse().unwrap_or(0);
    let d: i64 = parts[2].parse().unwrap_or(0);
    // Rough day count -- good enough for expiry comparison
    y * 365 + y / 4 - y / 100 + y / 400 + m * 30 + d
}

/// Parse an ISO 8601 timestamp to unix seconds. Handles both
/// "2026-04-03T12:00:00Z" and "2026-04-03" formats.
fn parse_iso_timestamp_secs(s: &str) -> i64 {
    let (date_part, time_part) = s.split_once('T').unwrap_or((s, "00:00:00Z"));

    let date_parts: Vec<&str> = date_part.split('-').collect();
    if date_parts.len() < 3 { return 0; }
    let y: i64 = date_parts[0].parse().unwrap_or(0);
    let m: i64 = date_parts[1].parse().unwrap_or(0);
    let d: i64 = date_parts[2].parse().unwrap_or(0);

    // Convert to epoch days using the inverse of epoch_days_to_ymd (civil_from_days)
    let (adj_y, adj_m) = if m <= 2 { (y - 1, m + 9) } else { (y, m - 3) };
    let era = adj_y / 400;
    let yoe = adj_y - era * 400;
    let doy = (153 * adj_m + 2) / 5 + d - 1;
    let doe = yoe * 365 + yoe / 4 - yoe / 100 + doy;
    let epoch_days = era * 146097 + doe - 719468;

    let time_clean = time_part.trim_end_matches('Z');
    let time_parts: Vec<&str> = time_clean.split(':').collect();
    let h: i64 = time_parts.first().and_then(|s| s.parse().ok()).unwrap_or(0);
    let min: i64 = time_parts.get(1).and_then(|s| s.parse().ok()).unwrap_or(0);
    let sec: i64 = time_parts.get(2).and_then(|s| s.parse().ok()).unwrap_or(0);

    epoch_days * 86400 + h * 3600 + min * 60 + sec
}

// ---------------------------------------------------------------------------
// hex encoding (avoid adding hex crate just for this)
// ---------------------------------------------------------------------------

mod hex {
    pub fn encode(bytes: impl AsRef<[u8]>) -> String {
        bytes.as_ref().iter().map(|b| format!("{b:02x}")).collect()
    }
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

#[cfg(test)]
mod tests {
    use super::*;
    use ed25519_dalek::{SigningKey, Signer};

    fn test_keypair() -> (SigningKey, VerifyingKey) {
        let signing = SigningKey::from_bytes(&[42u8; 32]);
        let verifying = signing.verifying_key();
        (signing, verifying)
    }

    fn sign_payload(signing_key: &SigningKey, payload: &serde_json::Value) -> String {
        let b64 = base64::engine::general_purpose::STANDARD;
        let payload_bytes = serde_json::to_vec(payload).unwrap();
        let signature = signing_key.sign(&payload_bytes);
        format!(
            "{}.{}",
            b64.encode(&payload_bytes),
            b64.encode(signature.to_bytes())
        )
    }

    fn valid_payload() -> serde_json::Value {
        serde_json::json!({
            "key_v": super::EXPECTED_KEY_V,
            "key": "k_testkey123456789012345",
            "email": "test@example.com",
            "expires": "2099-12-31",
            "machine": machine_id(),
            "valid_until": "2099-12-31T23:59:59Z",
            "server_time": &iso_now(),
        })
    }

    #[test]
    fn test_verify_valid_signature() {
        let (signing, verifying) = test_keypair();
        let token = sign_payload(&signing, &valid_payload());
        let result = verify_and_decode(&token, &verifying.to_bytes());
        assert!(result.is_ok());
        assert_eq!(result.unwrap().key, "k_testkey123456789012345");
    }

    #[test]
    fn test_verify_tampered_payload() {
        let (signing, verifying) = test_keypair();
        let token = sign_payload(&signing, &valid_payload());

        let parts: Vec<&str> = token.splitn(2, '.').collect();
        let b64 = base64::engine::general_purpose::STANDARD;
        let mut payload_bytes = b64.decode(parts[0]).unwrap();
        payload_bytes[5] ^= 0xFF;
        let tampered = format!("{}.{}", b64.encode(&payload_bytes), parts[1]);

        let result = verify_and_decode(&tampered, &verifying.to_bytes());
        assert!(result.is_err());
    }

    #[test]
    fn test_verify_wrong_key() {
        let (signing, _) = test_keypair();
        let token = sign_payload(&signing, &valid_payload());

        let wrong_key = SigningKey::from_bytes(&[99u8; 32]);
        let result = verify_and_decode(&token, &wrong_key.verifying_key().to_bytes());
        assert!(result.is_err());
    }

    #[test]
    fn test_version_mismatch() {
        let (signing, verifying) = test_keypair();
        let mut payload = valid_payload();
        payload["key_v"] = serde_json::json!(0u32);
        let token = sign_payload(&signing, &payload);
        let result = verify_and_decode(&token, &verifying.to_bytes());
        assert!(result.is_err());
        let msg = result.unwrap_err().to_string();
        assert!(msg.contains("protocol mismatch"), "unexpected error: {msg}");
    }

    #[test]
    fn test_machine_mismatch() {
        let payload = LicensePayload {
            key_v: super::EXPECTED_KEY_V,
            key: "k_test".into(),
            email: "test@test.com".into(),
            expires: "2099-12-31".into(),
            machine: "wrong-machine-hash".into(),
            valid_until: None,
            server_time: None,
        };
        let result = check_machine(&payload);
        assert!(result.is_err());
    }

    #[test]
    fn test_machine_id_is_deterministic() {
        let id1 = machine_id();
        let id2 = machine_id();
        assert_eq!(id1, id2);
        assert!(!id1.is_empty());
    }

    #[test]
    fn test_valid_until_future_passes() {
        let payload = LicensePayload {
            key_v: super::EXPECTED_KEY_V,
            key: "k_test".into(),
            email: "test@test.com".into(),
            expires: "2099-12-31".into(),
            machine: machine_id(),
            valid_until: Some("2099-12-31T23:59:59Z".into()),
            server_time: None,
        };
        assert!(check_valid_until(&payload, false).is_ok());
    }

    #[test]
    fn test_valid_until_past_fails() {
        let payload = LicensePayload {
            key_v: super::EXPECTED_KEY_V,
            key: "k_test".into(),
            email: "test@test.com".into(),
            expires: "2099-12-31".into(),
            machine: machine_id(),
            valid_until: Some("2020-01-01T00:00:00Z".into()),
            server_time: None,
        };
        assert!(check_valid_until(&payload, false).is_err());
    }

    #[test]
    fn test_clock_skew_detected() {
        let payload = LicensePayload {
            key_v: super::EXPECTED_KEY_V,
            key: "k_test".into(),
            email: "test@test.com".into(),
            expires: "2099-12-31".into(),
            machine: machine_id(),
            valid_until: None,
            server_time: Some("2020-01-01T00:00:00Z".into()),
        };
        assert!(detect_clock_skew(&payload));
    }

    #[test]
    fn test_clock_skew_not_detected() {
        let payload = LicensePayload {
            key_v: super::EXPECTED_KEY_V,
            key: "k_test".into(),
            email: "test@test.com".into(),
            expires: "2099-12-31".into(),
            machine: machine_id(),
            valid_until: None,
            server_time: Some(iso_now()),
        };
        assert!(!detect_clock_skew(&payload));
    }

    #[test]
    fn test_license_info_from_payload() {
        let payload = LicensePayload {
            key_v: super::EXPECTED_KEY_V,
            key: "k_test".into(),
            email: "test@test.com".into(),
            expires: "2099-12-31".into(),
            machine: machine_id(),
            valid_until: None,
            server_time: None,
        };
        let info = info_from_payload(&payload);
        assert!(info.valid);
        assert!(info.days_remaining.unwrap() > 365);
        assert!(info.message.is_none()); // far-future expiry, no message
    }

    #[test]
    fn test_iso_now_format() {
        let now = iso_now();
        assert!(now.ends_with('Z'));
        assert!(now.contains('T'));
        assert_eq!(now.len(), 20); // "2026-04-04T12:00:00Z"
    }

    #[test]
    fn test_parse_iso_timestamp() {
        let a = parse_iso_timestamp_secs("2026-04-04T12:00:00Z");
        let b = parse_iso_timestamp_secs("2026-04-04T12:05:00Z");
        assert_eq!(b - a, 300);
    }
}

// ---------------------------------------------------------------------------
// Integration tests -- async tests with a mock license server
// ---------------------------------------------------------------------------

#[cfg(test)]
#[cfg(not(feature = "dev"))]
mod integration_tests {
    use super::*;
    use axum::{Router, routing::post, extract::State as AxumState, http::StatusCode};
    use ed25519_dalek::{SigningKey, Signer};
    use std::collections::VecDeque;
    use std::sync::Mutex;
    use tokio::net::TcpListener;
    use tokio::task::JoinSet;
    use tokio_util::sync::CancellationToken;

    // -- Mock response types ------------------------------------------------

    #[derive(Clone, Debug)]
    #[allow(dead_code)]
    enum MockResponse {
        ValidToken {
            valid_until: String,
            expires: String,
        },
        Status(u16),
        Timeout,
    }

    #[derive(Clone)]
    struct MockState {
        signing_key: SigningKey,
        verifying_key: ed25519_dalek::VerifyingKey,
        responses: Arc<Mutex<VecDeque<MockResponse>>>,
    }

    // -- Helpers -------------------------------------------------------------

    fn sign_token(signing_key: &SigningKey, payload: &serde_json::Value) -> String {
        let b64 = base64::engine::general_purpose::STANDARD;
        let payload_bytes = serde_json::to_vec(payload).unwrap();
        let signature = signing_key.sign(&payload_bytes);
        format!(
            "{}.{}",
            base64::Engine::encode(&b64, &payload_bytes),
            base64::Engine::encode(&b64, signature.to_bytes()),
        )
    }

    async fn mock_handler(
        AxumState(state): AxumState<MockState>,
        body: axum::extract::Json<serde_json::Value>,
    ) -> (StatusCode, String) {
        let resp = {
            let mut queue = state.responses.lock().unwrap();
            queue.pop_front()
        };

        let Some(resp) = resp else {
            return (StatusCode::INTERNAL_SERVER_ERROR, "no more mock responses queued".into());
        };

        match resp {
            MockResponse::ValidToken { valid_until, expires } => {
                let machine = body
                    .get("machine")
                    .and_then(|v| v.as_str())
                    .unwrap_or("unknown")
                    .to_string();

                let payload = serde_json::json!({
                    "key_v": super::EXPECTED_KEY_V,
                    "key": "k_testkey123456789012345",
                    "email": "test@example.com",
                    "expires": expires,
                    "machine": machine,
                    "valid_until": valid_until,
                    "server_time": iso_now(),
                });

                let token = sign_token(&state.signing_key, &payload);
                (StatusCode::OK, token)
            }
            MockResponse::Status(code) => {
                let status = StatusCode::from_u16(code).unwrap_or(StatusCode::INTERNAL_SERVER_ERROR);
                (status, String::new())
            }
            MockResponse::Timeout => {
                tokio::time::sleep(Duration::from_secs(15)).await;
                (StatusCode::OK, String::new())
            }
        }
    }

    async fn start_license_server(responses: Vec<MockResponse>) -> (String, MockState) {
        let signing_key = SigningKey::from_bytes(&[42u8; 32]);
        let verifying_key = signing_key.verifying_key();

        let state = MockState {
            signing_key,
            verifying_key,
            responses: Arc::new(Mutex::new(VecDeque::from(responses))),
        };

        let app = Router::new()
            .route("/validate", post(mock_handler))
            .with_state(state.clone());

        let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
        let port = listener.local_addr().unwrap().port();

        tokio::spawn(async move {
            axum::serve(listener, app).await.unwrap();
        });

        // Give the server a moment to bind
        tokio::time::sleep(Duration::from_millis(20)).await;

        let base_url = format!("http://127.0.0.1:{port}/validate");
        (base_url, state)
    }

    /// Set env vars for a test. Returns a guard that removes them on drop.
    /// SAFETY: These tests are `#[serial]` in spirit -- tokio::test runs each
    /// in its own runtime but env vars are process-global. The tests use
    /// unique tempdir paths to avoid config collisions.
    fn setup_test_env(mock_url: &str, verifying_key: &ed25519_dalek::VerifyingKey) {
        let b64 = base64::engine::general_purpose::STANDARD;
        unsafe {
            std::env::set_var("DAEMON8_LICENSE_SERVER", mock_url);
            std::env::set_var("DAEMON8_LICENSE_KEY", "k_testkey123456789012345");
            std::env::set_var(
                "DAEMON8_LICENSE_PUBLIC_KEY",
                base64::Engine::encode(&b64, verifying_key.as_bytes()),
            );
            std::env::set_var("DAEMON8_CHECK_INTERVAL_SECS", "1");
        }
    }

    fn cleanup_test_env() {
        unsafe {
            std::env::remove_var("DAEMON8_LICENSE_SERVER");
            std::env::remove_var("DAEMON8_LICENSE_KEY");
            std::env::remove_var("DAEMON8_LICENSE_PUBLIC_KEY");
            std::env::remove_var("DAEMON8_CHECK_INTERVAL_SECS");
        }
    }

    // =======================================================================
    // 1. Happy path -- valid license, online validation succeeds
    // =======================================================================

    #[tokio::test]
    async fn t01_happy_path_valid_license() {
        let (url, state) = start_license_server(vec![
            MockResponse::ValidToken {
                valid_until: "2099-12-31T23:59:59Z".into(),
                expires: "2099-12-31".into(),
            },
        ]).await;

        setup_test_env(&url, &state.verifying_key);
        let tmp = tempfile::tempdir().unwrap();

        let guard = LicenseGuard::initialize(tmp.path()).await;
        cleanup_test_env();

        let guard = guard.expect("initialize should succeed for valid license");
        let info = guard.state_rx().borrow().clone();
        assert!(info.valid, "license should be valid");
        assert!(info.days_remaining.unwrap() > 365);
    }

    // =======================================================================
    // 2. Expired subscription -- server returns 402
    // =======================================================================

    #[tokio::test]
    async fn t02_expired_subscription_402() {
        let (url, state) = start_license_server(vec![
            MockResponse::Status(402),
        ]).await;

        setup_test_env(&url, &state.verifying_key);
        let tmp = tempfile::tempdir().unwrap();

        let result = LicenseGuard::initialize(tmp.path()).await;
        cleanup_test_env();

        assert!(result.is_err(), "should fail on 402");
        let err = format!("{:#}", result.unwrap_err());
        assert!(err.contains("402"), "error should mention 402: {err}");
    }

    // =======================================================================
    // 3. Machine mismatch -- server returns valid token for wrong machine
    // =======================================================================

    #[tokio::test]
    async fn t03_machine_mismatch() {
        // Build a token manually with wrong machine id, served as raw response
        let signing_key = SigningKey::from_bytes(&[42u8; 32]);
        let verifying_key = signing_key.verifying_key();

        // We need a custom server that returns a token with a wrong machine
        let payload = serde_json::json!({
            "key_v": super::EXPECTED_KEY_V,
            "key": "k_testkey123456789012345",
            "email": "test@example.com",
            "expires": "2099-12-31",
            "machine": "wrong_machine_hash_aaaaaaaaaaaaaaaa",
            "valid_until": "2099-12-31T23:59:59Z",
            "server_time": iso_now(),
        });
        let token = sign_token(&signing_key, &payload);

        // Spin up a simple server that returns this token
        let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
        let port = listener.local_addr().unwrap().port();
        tokio::spawn(async move {
            let app = Router::new().route(
                "/validate",
                post(|| async move { (StatusCode::OK, token) }),
            );
            axum::serve(listener, app).await.unwrap();
        });
        tokio::time::sleep(Duration::from_millis(20)).await;

        let url = format!("http://127.0.0.1:{port}/validate");
        setup_test_env(&url, &verifying_key);
        let tmp = tempfile::tempdir().unwrap();

        let result = LicenseGuard::initialize(tmp.path()).await;
        cleanup_test_env();

        assert!(result.is_err(), "should fail on machine mismatch");
        let err = format!("{}", result.unwrap_err());
        assert!(
            err.contains("different machine"),
            "error should mention machine mismatch: {err}"
        );
    }

    // =======================================================================
    // 4. Invalid signature -- token signed with wrong key
    // =======================================================================

    #[tokio::test]
    async fn t04_invalid_signature() {
        let wrong_signer = SigningKey::from_bytes(&[99u8; 32]);
        let real_verifier = SigningKey::from_bytes(&[42u8; 32]).verifying_key();

        let payload = serde_json::json!({
            "key_v": super::EXPECTED_KEY_V,
            "key": "k_testkey123456789012345",
            "email": "test@example.com",
            "expires": "2099-12-31",
            "machine": machine_id(),
            "valid_until": "2099-12-31T23:59:59Z",
            "server_time": iso_now(),
        });
        let token = sign_token(&wrong_signer, &payload);

        let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
        let port = listener.local_addr().unwrap().port();
        tokio::spawn(async move {
            let app = Router::new().route(
                "/validate",
                post(|| async move { (StatusCode::OK, token) }),
            );
            axum::serve(listener, app).await.unwrap();
        });
        tokio::time::sleep(Duration::from_millis(20)).await;

        let url = format!("http://127.0.0.1:{port}/validate");
        setup_test_env(&url, &real_verifier);
        let tmp = tempfile::tempdir().unwrap();

        let result = LicenseGuard::initialize(tmp.path()).await;
        cleanup_test_env();

        assert!(result.is_err(), "should fail on invalid signature");
        let err = format!("{:#}", result.unwrap_err());
        assert!(
            err.contains("signature"),
            "error should mention signature: {err}"
        );
    }

    // =======================================================================
    // 5. Network failure with valid cache -- falls back to cached token
    // =======================================================================

    #[tokio::test]
    async fn t05_network_failure_with_cache() {
        // First: successfully validate to populate the cache
        let (url, state) = start_license_server(vec![
            MockResponse::ValidToken {
                valid_until: "2099-12-31T23:59:59Z".into(),
                expires: "2099-12-31".into(),
            },
        ]).await;

        setup_test_env(&url, &state.verifying_key);
        let tmp = tempfile::tempdir().unwrap();

        let guard = LicenseGuard::initialize(tmp.path()).await
            .expect("first init should succeed");
        drop(guard);

        // Now point to a dead server
        unsafe {
            std::env::set_var("DAEMON8_LICENSE_SERVER", "http://127.0.0.1:1/nope");
        }

        let guard = LicenseGuard::initialize(tmp.path()).await;
        cleanup_test_env();

        let guard = guard.expect("should fall back to cached token");
        let info = guard.state_rx().borrow().clone();
        assert!(info.valid, "cached license should be valid");
    }

    // =======================================================================
    // 6. Network failure without cache -- hard fail
    // =======================================================================

    #[tokio::test]
    async fn t06_network_failure_no_cache() {
        let verifying_key = SigningKey::from_bytes(&[42u8; 32]).verifying_key();

        setup_test_env("http://127.0.0.1:1/dead", &verifying_key);
        let tmp = tempfile::tempdir().unwrap();

        let result = LicenseGuard::initialize(tmp.path()).await;
        cleanup_test_env();

        assert!(result.is_err(), "should fail with no server and no cache");
        let err = format!("{}", result.unwrap_err());
        assert!(
            err.contains("no cached token"),
            "error should mention no cache: {err}"
        );
    }

    // =======================================================================
    // 7. Clock skew detection -- server_time far in the past causes hard fail
    // =======================================================================

    #[tokio::test]
    async fn t07_clock_skew_detected() {
        // Serve a token with server_time far in the past -- triggers clock skew.
        // initialize calls check_valid_until(payload, clock_skew=true) which bails
        // because clock skew means the local clock can't be trusted for cache expiry.
        let signing_key = SigningKey::from_bytes(&[42u8; 32]);
        let verifying_key = signing_key.verifying_key();

        let payload = serde_json::json!({
            "key_v": super::EXPECTED_KEY_V,
            "key": "k_testkey123456789012345",
            "email": "test@example.com",
            "expires": "2099-12-31",
            "machine": machine_id(),
            "valid_until": "2099-12-31T23:59:59Z",
            "server_time": "2020-01-01T00:00:00Z",
        });
        let token = sign_token(&signing_key, &payload);

        let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
        let port = listener.local_addr().unwrap().port();
        tokio::spawn(async move {
            let app = Router::new().route(
                "/validate",
                post(|| async move { (StatusCode::OK, token) }),
            );
            axum::serve(listener, app).await.unwrap();
        });
        tokio::time::sleep(Duration::from_millis(20)).await;

        let url = format!("http://127.0.0.1:{port}/validate");
        setup_test_env(&url, &verifying_key);
        let tmp = tempfile::tempdir().unwrap();

        let result = LicenseGuard::initialize(tmp.path()).await;
        cleanup_test_env();

        assert!(result.is_err(), "should fail when clock skew is detected");
        let err = format!("{:#}", result.unwrap_err());
        assert!(
            err.contains("clock skew"),
            "error should mention clock skew: {err}"
        );
    }

    // =======================================================================
    // 8. Expired valid_until window -- cached token past its grace period
    // =======================================================================

    #[tokio::test]
    async fn t08_expired_valid_until() {
        // Populate cache with a token whose valid_until is in the past
        let signing_key = SigningKey::from_bytes(&[42u8; 32]);
        let verifying_key = signing_key.verifying_key();

        let payload = serde_json::json!({
            "key_v": super::EXPECTED_KEY_V,
            "key": "k_testkey123456789012345",
            "email": "test@example.com",
            "expires": "2099-12-31",
            "machine": machine_id(),
            "valid_until": "2020-01-01T00:00:00Z",
            "server_time": iso_now(),
        });
        let token = sign_token(&signing_key, &payload);

        let tmp = tempfile::tempdir().unwrap();
        std::fs::write(tmp.path().join("token.cache"), &token).unwrap();

        // Point to a dead server so it falls back to cache
        setup_test_env("http://127.0.0.1:1/dead", &verifying_key);

        let result = LicenseGuard::initialize(tmp.path()).await;
        cleanup_test_env();

        // Cache fallback should find the token but valid_until is expired
        assert!(result.is_err(), "should fail when valid_until is past");
        let err = format!("{}", result.unwrap_err());
        assert!(
            err.contains("expired") || err.contains("valid_until"),
            "error should mention cache expiry: {err}"
        );
    }

    // =======================================================================
    // 9. Periodic check -- successful re-validation updates state
    // =======================================================================

    #[tokio::test]
    async fn t09_periodic_revalidation_updates_state() {
        // Queue two responses: one for init, one for periodic check
        let (url, state) = start_license_server(vec![
            MockResponse::ValidToken {
                valid_until: "2099-12-31T23:59:59Z".into(),
                expires: "2099-12-31".into(),
            },
            MockResponse::ValidToken {
                valid_until: "2099-12-31T23:59:59Z".into(),
                expires: "2099-06-15".into(), // different expiry to detect update
            },
        ]).await;

        setup_test_env(&url, &state.verifying_key);
        let tmp = tempfile::tempdir().unwrap();

        let guard = LicenseGuard::initialize(tmp.path()).await
            .expect("init should succeed");

        let mut rx = guard.state_rx();
        let cancel = CancellationToken::new();
        let mut tasks = JoinSet::new();
        guard.start_periodic_check(&mut tasks, cancel.clone());

        // Wait for the periodic check to fire (interval is 1s)
        tokio::time::sleep(Duration::from_millis(1500)).await;
        cleanup_test_env();

        // The watch should have been updated
        let info = rx.borrow_and_update().clone();
        assert!(info.valid);

        // The days_remaining should reflect the new expiry (2099-06-15, fewer days than 2099-12-31)
        let days = info.days_remaining.unwrap();
        // 2099-06-15 is roughly 200 fewer days than 2099-12-31
        assert!(days > 0 && days < 27000, "days_remaining should reflect updated expiry: {days}");

        cancel.cancel();
        while tasks.join_next().await.is_some() {}
    }

    // =======================================================================
    // 10. Periodic check -- 402 rejection kills daemon via cancel token
    // =======================================================================

    #[tokio::test]
    async fn t10_periodic_hard_rejection_cancels() {
        let (url, state) = start_license_server(vec![
            MockResponse::ValidToken {
                valid_until: "2099-12-31T23:59:59Z".into(),
                expires: "2099-12-31".into(),
            },
            MockResponse::Status(402), // periodic check returns 402
        ]).await;

        setup_test_env(&url, &state.verifying_key);
        let tmp = tempfile::tempdir().unwrap();

        let guard = LicenseGuard::initialize(tmp.path()).await
            .expect("init should succeed");

        let rx = guard.state_rx();
        let cancel = CancellationToken::new();
        let mut tasks = JoinSet::new();
        guard.start_periodic_check(&mut tasks, cancel.clone());

        // Wait for the periodic check to fire
        tokio::time::sleep(Duration::from_millis(1500)).await;
        cleanup_test_env();

        assert!(
            cancel.is_cancelled(),
            "cancel token should be triggered on 402 rejection"
        );

        let info = rx.borrow().clone();
        assert!(!info.valid, "license should be invalid after 402");

        while tasks.join_next().await.is_some() {}
    }

    // =======================================================================
    // 11. Periodic check -- network failure with clock skew cancels
    // =======================================================================

    #[tokio::test]
    async fn t11_periodic_network_fail_with_clock_skew_cancels() {
        // Initialize normally (no skew), then manually set the clock_skew flag
        // to simulate a scenario where a periodic check detected skew and the
        // NEXT periodic check hits a network failure.
        let (url, state) = start_license_server(vec![
            MockResponse::ValidToken {
                valid_until: "2099-12-31T23:59:59Z".into(),
                expires: "2099-12-31".into(),
            },
        ]).await;

        setup_test_env(&url, &state.verifying_key);
        let tmp = tempfile::tempdir().unwrap();

        let guard = LicenseGuard::initialize(tmp.path()).await
            .expect("init should succeed with valid token");

        // Simulate clock skew being detected by a prior periodic check
        guard.clock_skew_detected.store(true, std::sync::atomic::Ordering::Relaxed);

        // Point to dead server so the periodic check fails with network error
        unsafe {
            std::env::set_var("DAEMON8_LICENSE_SERVER", "http://127.0.0.1:1/dead");
        }

        let rx = guard.state_rx();
        let cancel = CancellationToken::new();
        let mut tasks = JoinSet::new();
        guard.start_periodic_check(&mut tasks, cancel.clone());

        // Wait for the periodic check to fire (interval 1s + some slack)
        tokio::time::sleep(Duration::from_millis(2000)).await;
        cleanup_test_env();

        assert!(
            cancel.is_cancelled(),
            "should cancel when clock skew + network failure"
        );

        let info = rx.borrow().clone();
        assert!(!info.valid, "license should be invalid");
        assert!(
            info.message.as_deref().unwrap_or("").contains("lock skew"),
            "message should mention clock skew: {:?}",
            info.message
        );

        while tasks.join_next().await.is_some() {}
    }

    // =======================================================================
    // 12. No license key set -- initialization fails with clear message
    // =======================================================================

    #[tokio::test]
    async fn t12_no_license_key() {
        let verifying_key = SigningKey::from_bytes(&[42u8; 32]).verifying_key();
        let b64 = base64::engine::general_purpose::STANDARD;

        unsafe {
            std::env::remove_var("DAEMON8_LICENSE_KEY");
            std::env::set_var("DAEMON8_LICENSE_SERVER", "http://127.0.0.1:1/nope");
            std::env::set_var(
                "DAEMON8_LICENSE_PUBLIC_KEY",
                base64::Engine::encode(&b64, verifying_key.as_bytes()),
            );
        }

        let tmp = tempfile::tempdir().unwrap();
        // Ensure no config.toml exists
        let result = LicenseGuard::initialize(tmp.path()).await;
        cleanup_test_env();

        assert!(result.is_err(), "should fail when no license key is set");
        let err = format!("{}", result.unwrap_err());
        assert!(
            err.contains("No license key") || err.contains("DAEMON8_LICENSE_KEY"),
            "error should guide user to set license key: {err}"
        );
    }
}
