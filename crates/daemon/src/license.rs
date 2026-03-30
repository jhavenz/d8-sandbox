use std::io::{IsTerminal, Write};
use std::path::{Path, PathBuf};
use std::time::Duration;

use anyhow::{Context, Result};
use base64::Engine;
use ed25519_dalek::{Signature, VerifyingKey, PUBLIC_KEY_LENGTH, SIGNATURE_LENGTH};
use sha2::{Digest, Sha256};

const LICENSE_SERVER: &str = "https://daemonai.havy.tech/api/validate";

// Embedded public key -- generated once, never changes.
// In dev builds this is a placeholder; production builds use the real key.
#[cfg(not(feature = "dev"))]
const PUBLIC_KEY_BYTES: [u8; PUBLIC_KEY_LENGTH] = *include_bytes!("../keys/public.key");

#[derive(Debug, serde::Deserialize)]
struct LicensePayload {
    key: String,
    email: String,
    expires: String,
    machine: String,
}

pub enum LicenseStatus {
    Valid,
    GracePeriod { days_past: i64 },
    ReadOnly { days_past: i64 },
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

#[cfg(feature = "dev")]
pub fn check(_config_dir: &Path) -> Result<LicenseStatus> {
    tracing::debug!("license check skipped (dev build)");
    Ok(LicenseStatus::Valid)
}

#[cfg(not(feature = "dev"))]
pub fn check(config_dir: &Path) -> Result<LicenseStatus> {
    let license_path = config_dir.join("license");

    if !license_path.exists() {
        let key = obtain_license_key(config_dir)?;
        let token = validate_online(&key)?;
        std::fs::create_dir_all(config_dir).ok();
        std::fs::write(&license_path, &token)
            .with_context(|| format!("writing license to {}", license_path.display()))?;
    }

    let token = std::fs::read_to_string(&license_path)
        .context("reading license file")?;
    let payload = verify_and_decode(&token, &PUBLIC_KEY_BYTES)?;

    check_machine(&payload)?;
    let status = check_expiry(&payload)?;

    if needs_refresh(&payload) {
        let key = payload.key.clone();
        let path = license_path.clone();
        std::thread::spawn(move || {
            let _ = refresh_license(&key, &path);
        });
    }

    Ok(status)
}

// ---------------------------------------------------------------------------
// Key input (interactive + env var + config)
// ---------------------------------------------------------------------------

#[cfg(not(feature = "dev"))]
fn obtain_license_key(config_dir: &Path) -> Result<String> {
    if let Ok(key) = std::env::var("DAEMONAI_LICENSE_KEY") {
        if !key.is_empty() {
            return Ok(key);
        }
    }

    let config_path = config_dir.join("config.toml");
    if config_path.exists() {
        if let Ok(contents) = std::fs::read_to_string(&config_path) {
            if let Ok(val) = contents.parse::<toml::Table>() {
                if let Some(licensing) = val.get("licensing").and_then(|v| v.as_table()) {
                    if let Some(key) = licensing.get("key").and_then(|v| v.as_str()) {
                        if !key.is_empty() {
                            return Ok(key.to_string());
                        }
                    }
                }
            }
        }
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
        "No license key found. Set DAEMONAI_LICENSE_KEY env var, \
         add [licensing] key = \"...\" to config.toml, \
         or run interactively. Purchase at https://daemonai.havy.tech"
    );
}

// ---------------------------------------------------------------------------
// Online validation
// ---------------------------------------------------------------------------

#[cfg(not(feature = "dev"))]
fn validate_online(key: &str) -> Result<String> {
    let machine = machine_id();
    let body = serde_json::json!({
        "key": key,
        "machine": machine,
    });

    let agent = ureq::Agent::config_builder()
        .timeout_global(Some(Duration::from_secs(10)))
        .build()
        .new_agent();

    let mut resp = agent.post(LICENSE_SERVER)
        .header("Content-Type", "application/json")
        .send_json(&body)
        .context("license validation request failed")?;

    if resp.status() != 200 {
        anyhow::bail!("license validation failed (HTTP {})", resp.status());
    }

    let token: String = resp.body_mut().read_to_string()
        .context("reading license response")?;

    // Verify the token we just received before saving
    verify_and_decode(&token, &PUBLIC_KEY_BYTES)?;

    Ok(token)
}

#[cfg(not(feature = "dev"))]
fn refresh_license(key: &str, license_path: &Path) {
    if let Ok(token) = validate_online(key) {
        let _ = std::fs::write(license_path, &token);
        tracing::debug!("license refreshed");
    }
}

// ---------------------------------------------------------------------------
// Token verification
// ---------------------------------------------------------------------------

pub(crate) fn verify_and_decode(token: &str, public_key_bytes: &[u8; PUBLIC_KEY_LENGTH]) -> Result<LicensePayload> {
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
// Expiry and machine checks
// ---------------------------------------------------------------------------

fn check_expiry(payload: &LicensePayload) -> Result<LicenseStatus> {
    let today = chrono_today();
    let expires = &payload.expires;

    if today <= *expires {
        return Ok(LicenseStatus::Valid);
    }

    let days_past = days_since_expiry(&today, expires);

    if days_past <= 14 {
        tracing::warn!("License expired {} days ago. Renew at https://daemonai.havy.tech", days_past);
        Ok(LicenseStatus::GracePeriod { days_past })
    } else if days_past <= 21 {
        tracing::warn!("License expired {} days ago. Read-only mode. Renew at https://daemonai.havy.tech", days_past);
        Ok(LicenseStatus::ReadOnly { days_past })
    } else {
        anyhow::bail!(
            "License expired {} days ago. Renew at https://daemonai.havy.tech",
            days_past
        );
    }
}

fn check_machine(payload: &LicensePayload) -> Result<()> {
    let current = machine_id();
    if payload.machine != current {
        anyhow::bail!(
            "License is registered to a different machine. \
             Run 'daemonai activate' to transfer your license."
        );
    }
    Ok(())
}

fn needs_refresh(payload: &LicensePayload) -> bool {
    let today = chrono_today();
    let days_until = days_until_expiry(&today, &payload.expires);
    days_until <= 7
}

// ---------------------------------------------------------------------------
// Machine fingerprint
// ---------------------------------------------------------------------------

pub(crate) fn machine_id() -> String {
    let raw = platform_machine_id();
    let mut hasher = Sha256::new();
    hasher.update(raw.as_bytes());
    hex::encode(hasher.finalize())
}

fn platform_machine_id() -> String {
    #[cfg(target_os = "macos")]
    {
        if let Ok(output) = std::process::Command::new("ioreg")
            .args(["-rd1", "-c", "IOPlatformExpertDevice"])
            .output()
        {
            let text = String::from_utf8_lossy(&output.stdout);
            for line in text.lines() {
                if line.contains("IOPlatformSerialNumber") {
                    if let Some(serial) = line.split('"').nth(3) {
                        return serial.to_string();
                    }
                }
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
// Date helpers (no chrono dependency -- simple string comparison)
// ---------------------------------------------------------------------------

fn chrono_today() -> String {
    let now = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .unwrap_or_default();
    let secs = now.as_secs();
    let days = secs / 86400;
    // Simple epoch-day to YYYY-MM-DD
    let (y, m, d) = epoch_days_to_ymd(days);
    format!("{y:04}-{m:02}-{d:02}")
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

fn days_since_expiry(today: &str, expires: &str) -> i64 {
    parse_date_days(today) - parse_date_days(expires)
}

fn days_until_expiry(today: &str, expires: &str) -> i64 {
    parse_date_days(expires) - parse_date_days(today)
}

fn parse_date_days(date: &str) -> i64 {
    let parts: Vec<&str> = date.split('-').collect();
    if parts.len() != 3 { return 0; }
    let y: i64 = parts[0].parse().unwrap_or(0);
    let m: i64 = parts[1].parse().unwrap_or(0);
    let d: i64 = parts[2].parse().unwrap_or(0);
    // Rough day count -- good enough for expiry comparison
    y * 365 + y / 4 - y / 100 + y / 400 + m * 30 + d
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
            "key": "DAI-test-001",
            "email": "test@example.com",
            "expires": "2099-12-31",
            "machine": machine_id(),
        })
    }

    #[test]
    fn test_verify_valid_signature() {
        let (signing, verifying) = test_keypair();
        let token = sign_payload(&signing, &valid_payload());
        let result = verify_and_decode(&token, &verifying.to_bytes());
        assert!(result.is_ok());
        assert_eq!(result.unwrap().key, "DAI-test-001");
    }

    #[test]
    fn test_verify_tampered_payload() {
        let (signing, verifying) = test_keypair();
        let token = sign_payload(&signing, &valid_payload());

        // Tamper with the payload
        let parts: Vec<&str> = token.splitn(2, '.').collect();
        let b64 = base64::engine::general_purpose::STANDARD;
        let mut payload_bytes = b64.decode(parts[0]).unwrap();
        payload_bytes[5] ^= 0xFF; // flip a byte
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
    fn test_expiry_valid() {
        let payload = LicensePayload {
            key: "DAI-test".into(),
            email: "test@test.com".into(),
            expires: "2099-12-31".into(),
            machine: machine_id(),
        };
        let result = check_expiry(&payload);
        assert!(matches!(result, Ok(LicenseStatus::Valid)));
    }

    #[test]
    fn test_expiry_grace_period() {
        let today = chrono_today();
        let days = parse_date_days(&today) - 10;
        let (y, m, d) = epoch_days_to_ymd((days as u64).wrapping_sub(719468 - 719468)); // approx
        // Use a date 10 days in the past
        let past = format!("{:04}-{:02}-{:02}",
            today[..4].parse::<i64>().unwrap(),
            today[5..7].parse::<i64>().unwrap(),
            (today[8..10].parse::<i64>().unwrap() - 10).max(1),
        );
        let payload = LicensePayload {
            key: "DAI-test".into(),
            email: "test@test.com".into(),
            expires: past,
            machine: machine_id(),
        };
        let result = check_expiry(&payload);
        assert!(matches!(result, Ok(LicenseStatus::GracePeriod { .. })));
    }

    #[test]
    fn test_expiry_hard_reject() {
        let payload = LicensePayload {
            key: "DAI-test".into(),
            email: "test@test.com".into(),
            expires: "2020-01-01".into(),
            machine: machine_id(),
        };
        let result = check_expiry(&payload);
        assert!(result.is_err());
    }

    #[test]
    fn test_machine_mismatch() {
        let payload = LicensePayload {
            key: "DAI-test".into(),
            email: "test@test.com".into(),
            expires: "2099-12-31".into(),
            machine: "wrong-machine-hash".into(),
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
}
