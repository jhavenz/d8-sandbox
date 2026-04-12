//! CapabilityGate — resolves the daemon's Pro/Free tier at startup.
//!
//! Four independent checks each vote Free or Pro. Aggregation is pessimistic:
//! any failing check lands the tier at Free, never panics, never hard-errors.
//! The resulting `Arc<Capability>` is computed once and threaded downstream to
//! FORGE (tool registration) and WARDEN (source spawn gates).
//!
//! Checks:
//!   1. binary_channel  — is this binary running in a Pro-eligible channel?
//!   2. config          — is a license key present in config or environment?
//!   3. entitlement     — does a cryptographically valid, machine-bound license exist?
//!   4. token_scope     — is the cached token within its validity window?
//!
//! Checks 3 and 4 delegate crypto to `crate::license::probe()` so signature
//! verification lives in exactly one place.

use std::sync::Arc;

use daemon8_types::{Capability, CapabilityTier, GateFailure};

use crate::config::Config;

/// Evaluate all 4 capability checks and return a shared `Arc<Capability>`.
/// Always returns successfully — failures are recorded inside `Capability::reasons`.
pub fn evaluate(config: &Config) -> Arc<Capability> {
    let mut reasons: Vec<GateFailure> = Vec::new();

    // --- Check 1: binary_channel -------------------------------------------
    // Dev builds are always Pro (used for local development and testing).
    // Release builds default to Pro-capable; set DAEMON8_FORCE_FREE=1 to
    // force Free mode (useful for QA and free-tier integration testing).
    check_binary_channel(&mut reasons);

    // --- Check 2: config ------------------------------------------------------
    // A license key must be discoverable: DAEMON8_LICENSE_KEY env var OR
    // [licensing] key = "..." in the platform config.toml.
    check_config(config, &mut reasons);

    // --- Checks 3 + 4: entitlement & token_scope ------------------------------
    // Both require loading and verifying the cached token; we probe once and
    // record each outcome independently so the reasons vec stays granular.
    check_entitlement_and_token_scope(&mut reasons);

    // Pessimistic aggregation: any failure → Free.
    let tier = if reasons.is_empty() {
        CapabilityTier::Pro
    } else {
        CapabilityTier::Free
    };

    Arc::new(Capability { tier, reasons })
}

// ---------------------------------------------------------------------------
// Check implementations
// ---------------------------------------------------------------------------

fn check_binary_channel(reasons: &mut Vec<GateFailure>) {
    // Dev builds always pass — no env check needed.
    #[cfg(not(feature = "dev"))]
    if std::env::var("DAEMON8_FORCE_FREE").as_deref() == Ok("1") {
        reasons.push(GateFailure {
            check: "binary_channel",
            reason: "DAEMON8_FORCE_FREE=1 is set; operating in Free mode".into(),
        });
    }
}

fn check_config(_config: &Config, reasons: &mut Vec<GateFailure>) {
    // Dev builds always pass — no key required during local development.
    #[cfg(not(feature = "dev"))]
    {
        let has_env_key = std::env::var("DAEMON8_LICENSE_KEY")
            .ok()
            .filter(|k| !k.is_empty())
            .is_some();

        if !has_env_key && !has_license_key_in_config() {
            reasons.push(GateFailure {
                check: "config",
                reason:
                    "no license key found in DAEMON8_LICENSE_KEY or config.toml [licensing].key"
                        .into(),
            });
        }
    }
}

/// Delegate entitlement (check 3) and token_scope (check 4) to license::probe().
/// Crypto verification, machine binding, and expiry checks are all handled there.
fn check_entitlement_and_token_scope(reasons: &mut Vec<GateFailure>) {
    let probe = crate::license::probe();

    if let Some(reason) = probe.entitlement {
        reasons.push(GateFailure {
            check: "entitlement",
            reason,
        });
    }

    if let Some(reason) = probe.token_scope {
        reasons.push(GateFailure {
            check: "token_scope",
            reason,
        });
    }
}

// ---------------------------------------------------------------------------
// Helpers (release only)
// ---------------------------------------------------------------------------

/// Returns true if config.toml contains a non-empty [licensing] key value.
/// Does not validate the key — that is entitlement's job.
#[cfg(not(feature = "dev"))]
fn has_license_key_in_config() -> bool {
    let config_path = crate::config::config_dir().join("config.toml");
    config_path.exists()
        && std::fs::read_to_string(&config_path)
            .ok()
            .and_then(|c| c.parse::<toml::Table>().ok())
            .and_then(|t| {
                t.get("licensing")?
                    .as_table()?
                    .get("key")?
                    .as_str()
                    .map(|k| !k.is_empty())
            })
            .unwrap_or(false)
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

#[cfg(test)]
mod tests {
    use std::env;
    use std::sync::Mutex;

    use daemon8_types::CapabilityTier;

    use super::*;
    use crate::config::Config;

    // Tests that mutate env vars must run serially.  `cargo test` runs tests
    // in parallel by default; this Mutex forces gate tests to sequence so one
    // test's env state does not bleed into another.
    static ENV_LOCK: Mutex<()> = Mutex::new(());

    // Case 1 — dev feature gate.  Only compiled with `--features dev`.
    // In dev builds every check is a no-op; the tier must be Pro with no failures.
    #[cfg(feature = "dev")]
    #[test]
    fn dev_feature_always_pro() {
        let cap = evaluate(&Config::default());
        assert_eq!(cap.tier, CapabilityTier::Pro);
        assert!(
            cap.reasons.is_empty(),
            "dev feature should produce zero gate failures, got: {:#?}",
            cap.reasons
        );
    }

    // Case 2 — DAEMON8_FORCE_FREE=1 forces a binary_channel failure.
    // Other checks may also fail; the assertion only requires binary_channel
    // to be present, confirming the env-override path fires.
    // Safety: serial (ENV_LOCK) and single-threaded test executor.
    #[cfg(not(feature = "dev"))]
    #[test]
    fn force_free_env_produces_binary_channel_failure() {
        let _guard = ENV_LOCK.lock().unwrap();
        // SAFETY: tests run serially via ENV_LOCK; no other thread reads these vars.
        unsafe {
            env::set_var("DAEMON8_FORCE_FREE", "1");
            env::remove_var("DAEMON8_LICENSE_KEY");
        }
        let cap = evaluate(&Config::default());
        // SAFETY: same as above.
        unsafe { env::remove_var("DAEMON8_FORCE_FREE") };

        assert_eq!(cap.tier, CapabilityTier::Free);
        assert!(
            cap.reasons.iter().any(|f| f.check == "binary_channel"),
            "expected binary_channel in reasons, got: {:#?}",
            cap.reasons
        );
    }

    // Case 3 — no license key triggers a config failure.
    // Assumes no DAEMON8_LICENSE_KEY env var and no config.toml on disk
    // (reliably true in CI; local runs with an installed license will have
    // the config check pass, but the tier will still be Free due to
    // entitlement/token_scope failures from the missing token cache).
    // Safety: serial (ENV_LOCK) and single-threaded test executor.
    #[cfg(not(feature = "dev"))]
    #[test]
    fn no_license_key_produces_config_failure() {
        let _guard = ENV_LOCK.lock().unwrap();
        // SAFETY: tests run serially via ENV_LOCK; no other thread reads these vars.
        unsafe {
            env::remove_var("DAEMON8_FORCE_FREE");
            env::remove_var("DAEMON8_LICENSE_KEY");
        }
        let cap = evaluate(&Config::default());

        assert_eq!(cap.tier, CapabilityTier::Free);
        assert!(
            cap.reasons.iter().any(|f| f.check == "config"),
            "expected config failure in reasons, got: {:#?}",
            cap.reasons
        );
    }

    // Case 4 — multiple independent failures are all recorded (pessimistic aggregation).
    // FORCE_FREE=1 produces binary_channel; missing key produces config.
    // Both must appear in reasons, proving the gate accumulates all failures
    // rather than short-circuiting after the first.
    // Safety: serial (ENV_LOCK) and single-threaded test executor.
    #[cfg(not(feature = "dev"))]
    #[test]
    fn multiple_failures_all_recorded() {
        let _guard = ENV_LOCK.lock().unwrap();
        // SAFETY: tests run serially via ENV_LOCK; no other thread reads these vars.
        unsafe {
            env::set_var("DAEMON8_FORCE_FREE", "1");
            env::remove_var("DAEMON8_LICENSE_KEY");
        }
        let cap = evaluate(&Config::default());
        // SAFETY: same as above.
        unsafe { env::remove_var("DAEMON8_FORCE_FREE") };

        assert_eq!(cap.tier, CapabilityTier::Free);
        assert!(
            cap.reasons.iter().any(|f| f.check == "binary_channel"),
            "binary_channel missing from: {:#?}",
            cap.reasons
        );
        assert!(
            cap.reasons.iter().any(|f| f.check == "config"),
            "config missing from: {:#?}",
            cap.reasons
        );
        assert!(
            cap.reasons.len() >= 2,
            "expected ≥ 2 failures, got: {:#?}",
            cap.reasons
        );
    }
}
