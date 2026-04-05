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

const LICENSE_SERVER: &str = "https://daemon8.ai/api/validate";
const CHECK_INTERVAL: Duration = Duration::from_secs(8 * 3600); // ~8 hours
const CLOCK_SKEW_THRESHOLD_SECS: i64 = 300; // 5 minutes

// Embedded public key -- production builds use the real key.
#[cfg(not(feature = "dev"))]
const PUBLIC_KEY_BYTES: [u8; PUBLIC_KEY_LENGTH] = *include_bytes!("../keys/public.key");

#[derive(Debug, serde::Deserialize, Clone)]
struct LicensePayload {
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
// LicenseGuard -- owns the license state and periodic check
// ---------------------------------------------------------------------------

pub struct LicenseGuard {
    state_tx: Arc<watch::Sender<LicenseInfo>>,
    config_dir: PathBuf,
    key: String,
    clock_skew_detected: Arc<AtomicBool>,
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
                verify_and_decode(&token, &PUBLIC_KEY_BYTES)?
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
            let mut interval = tokio::time::interval(CHECK_INTERVAL);
            interval.tick().await; // skip immediate first tick

            loop {
                tokio::select! {
                    _ = interval.tick() => {
                        match validate_online(&key).await {
                            Ok(token) => {
                                let _ = std::fs::write(&cache_path, &token);
                                match verify_and_decode(&token, &PUBLIC_KEY_BYTES) {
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
        .post(LICENSE_SERVER)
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
    verify_and_decode(&token, &PUBLIC_KEY_BYTES)?;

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
    let payload = verify_and_decode(&token, &PUBLIC_KEY_BYTES)?;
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
    fn test_machine_mismatch() {
        let payload = LicensePayload {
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
