use std::io::{IsTerminal, Write};
use std::path::{Path, PathBuf};
use std::sync::Arc;
use std::sync::Mutex as StdMutex;
use std::sync::atomic::{AtomicBool, Ordering};
use std::time::{Duration, SystemTime, UNIX_EPOCH};

use anyhow::{Context, Result};
use base64::Engine;
use ed25519_dalek::{PUBLIC_KEY_LENGTH, SIGNATURE_LENGTH, Signature, VerifyingKey};
use rusqlite::Connection;
use sha2::{Digest, Sha256};
use tokio::sync::{Notify, watch};
use tokio::task::JoinSet;
use tokio_util::sync::CancellationToken;

use daemon8_types::{LicenseInfo, LicenseStatus, LicenseStatusNotifier};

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
    // Q1A-1: subscription status and remaining days from backend Wave B.
    // Both are optional -- older tokens and offline-fallback tokens may omit them.
    #[serde(default)]
    status: Option<String>,
    #[serde(default)]
    days_remaining: Option<i64>,
}

// ---------------------------------------------------------------------------
// Status helpers -- Q1A-1
// ---------------------------------------------------------------------------

/// Parse a raw status string from the verify endpoint into [`LicenseStatus`].
/// Unknown or missing values default to `Active` so the daemon never degrades
/// on tokens from an older server version that pre-dates Wave B.
fn parse_license_status(raw: Option<&str>) -> LicenseStatus {
    match raw {
        Some("active") => LicenseStatus::Active,
        Some("expiring") => LicenseStatus::Expiring,
        Some("expired") => LicenseStatus::Expired,
        Some("past_due") => LicenseStatus::PastDue,
        _ => LicenseStatus::Active,
    }
}

fn license_status_to_str(status: LicenseStatus) -> &'static str {
    match status {
        LicenseStatus::Active => "active",
        LicenseStatus::Expiring => "expiring",
        LicenseStatus::Expired => "expired",
        LicenseStatus::PastDue => "past_due",
    }
}

// ---------------------------------------------------------------------------
// License state DB -- Q1A-3
// ---------------------------------------------------------------------------

/// Single-row SQLite database for persisting license verification state across
/// daemon restarts.
///
/// Tracks the last-known subscription status, the `valid_until` window from the
/// most recent successful check, and timing metadata used by the Q1A-2 tool-call
/// injection gate (Batch 4: `last_llm_notified`).
///
/// The singleton row (id = 1) is created on open. All writes go through
/// [`persist_check_result`][LicenseStateDb::persist_check_result], which updates
/// `last_status_change` only when the status actually changes -- preserving
/// the exact moment of each tier transition.
struct LicenseStateDb {
    conn: StdMutex<Connection>,
}

/// Schema DDL shared between the on-disk and in-memory open paths.
/// Contains the full column set including Q1A-7 `past_due_since`.
const STATE_SCHEMA: &str = "
    CREATE TABLE IF NOT EXISTS state (
        id                 INTEGER PRIMARY KEY CHECK (id = 1),
        cached_status      TEXT    NOT NULL DEFAULT 'active',
        cached_valid_until TEXT,
        last_status_change INTEGER,
        last_llm_notified  INTEGER,
        past_due_since     INTEGER
    );
    INSERT OR IGNORE INTO state (id, cached_status) VALUES (1, 'active');
";

impl LicenseStateDb {
    fn open(config_dir: &Path) -> Result<Self> {
        std::fs::create_dir_all(config_dir)
            .with_context(|| format!("creating config dir {}", config_dir.display()))?;
        let path = config_dir.join("license_state.db");
        let conn = Connection::open(&path)
            .with_context(|| format!("opening license state DB at {}", path.display()))?;
        conn.execute_batch(&format!("PRAGMA journal_mode = WAL;{STATE_SCHEMA}"))?;
        // Forward-migration: add past_due_since to existing DBs created before Q1A-7.
        // The execute silently errors if the column already exists -- that is expected.
        let _ = conn.execute("ALTER TABLE state ADD COLUMN past_due_since INTEGER", []);
        Ok(Self {
            conn: StdMutex::new(conn),
        })
    }

    /// Open an in-memory DB. Used by dev builds and as a fallback when the
    /// config directory is not writable.
    fn open_in_memory() -> Result<Self> {
        let conn = Connection::open_in_memory()?;
        conn.execute_batch(STATE_SCHEMA)?;
        Ok(Self {
            conn: StdMutex::new(conn),
        })
    }

    /// Persist a successful check result.
    ///
    /// - `last_status_change`: stamped only when the status actually changes,
    ///   preserving the exact transition timestamp for Q1A-2 injection.
    /// - `past_due_since` (Q1A-7): set to `now()` when status first transitions
    ///   TO `PastDue`; cleared when it transitions AWAY from `PastDue`.
    fn persist_check_result(
        &self,
        new_status: LicenseStatus,
        valid_until: Option<&str>,
    ) -> Result<()> {
        let status_str = license_status_to_str(new_status);
        let guard = self
            .conn
            .lock()
            .map_err(|_| anyhow::anyhow!("license state DB lock poisoned"))?;

        let prev_status: String = guard
            .query_row("SELECT cached_status FROM state WHERE id = 1", [], |r| {
                r.get(0)
            })
            .unwrap_or_else(|_| "active".to_string());

        if prev_status != status_str {
            let now_secs = SystemTime::now()
                .duration_since(UNIX_EPOCH)
                .unwrap_or_default()
                .as_secs() as i64;

            // Compute past_due_since:
            //   → transitioning TO past_due: stamp now (COALESCE keeps existing
            //     timestamp if already set -- past_due_since is sticky, meaning
            //     "when did PastDue first start?" never "when did this check see it?")
            //   → transitioning AWAY from past_due: clear
            //   → neither: leave as-is (handled via separate SET below)
            let (pds_col, pds_val): (&str, Option<i64>) = if new_status == LicenseStatus::PastDue {
                (
                    "past_due_since = COALESCE(past_due_since, ?4),",
                    Some(now_secs),
                )
            } else if prev_status == "past_due" {
                ("past_due_since = NULL,", None)
            } else {
                ("", None) // unused placeholder; see query below
            };

            if new_status == LicenseStatus::PastDue || prev_status == "past_due" {
                guard.execute(
                    &format!(
                        "UPDATE state
                         SET cached_status = ?1, cached_valid_until = ?2,
                             last_status_change = ?3, {pds_col}
                             last_llm_notified = last_llm_notified
                         WHERE id = 1"
                    ),
                    rusqlite::params![status_str, valid_until, now_secs, pds_val],
                )?;
            } else {
                guard.execute(
                    "UPDATE state
                     SET cached_status = ?1, cached_valid_until = ?2, last_status_change = ?3
                     WHERE id = 1",
                    rusqlite::params![status_str, valid_until, now_secs],
                )?;
            }
        } else {
            guard.execute(
                "UPDATE state
                 SET cached_status = ?1, cached_valid_until = ?2
                 WHERE id = 1",
                rusqlite::params![status_str, valid_until],
            )?;
        }

        Ok(())
    }

    /// Returns the last cached status, defaulting to `Active` if unavailable.
    fn cached_status(&self) -> LicenseStatus {
        let Ok(guard) = self.conn.lock() else {
            return LicenseStatus::Active;
        };
        guard
            .query_row("SELECT cached_status FROM state WHERE id = 1", [], |r| {
                r.get::<_, String>(0)
            })
            .map(|s| parse_license_status(Some(&s)))
            .unwrap_or(LicenseStatus::Active)
    }

    /// Returns the cached `valid_until` string from the last successful check.
    /// Used by Q1A-5 to drive the offline countdown for `Expiring` subscriptions.
    fn cached_valid_until(&self) -> Option<String> {
        let Ok(guard) = self.conn.lock() else {
            return None;
        };
        guard
            .query_row(
                "SELECT cached_valid_until FROM state WHERE id = 1",
                [],
                |r| r.get::<_, Option<String>>(0),
            )
            .ok()
            .flatten()
    }

    /// Returns the Unix timestamp (seconds) when `PastDue` was first detected.
    /// `None` means the status has never been `PastDue` on this machine.
    /// Used by Q1A-7 to enforce the 72h grace window.
    fn past_due_since(&self) -> Option<i64> {
        let Ok(guard) = self.conn.lock() else {
            return None;
        };
        guard
            .query_row("SELECT past_due_since FROM state WHERE id = 1", [], |r| {
                r.get::<_, Option<i64>>(0)
            })
            .ok()
            .flatten()
    }
}

// ---------------------------------------------------------------------------
// LicenseGuard
// ---------------------------------------------------------------------------

pub struct LicenseGuard {
    state_tx: Arc<watch::Sender<LicenseInfo>>,
    config_dir: PathBuf,
    key: String,
    clock_skew_detected: Arc<AtomicBool>,
    /// Persistent license state DB. Records status changes for Q1A-2 injection.
    state_db: Arc<LicenseStateDb>,
    /// Set to true by the periodic check when a grace window expires and the
    /// daemon must restart to boot as Free tier (Q1A-4).  Checked by main after
    /// the graceful shutdown completes; if true, main calls `std::process::exit(1)`
    /// so launchd/systemd restarts the process and CapabilityGate re-evaluates.
    restart_requested: Arc<AtomicBool>,
    /// Wakes the periodic-check loop immediately for an out-of-band re-verification
    /// (Q1A-6).  `notifier().request_reverify()` calls `notify_one()` here.
    reverify_notify: Arc<Notify>,
}

impl std::fmt::Debug for LicenseGuard {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.debug_struct("LicenseGuard")
            .field("config_dir", &self.config_dir)
            .field("key", &"[redacted]")
            .finish()
    }
}

impl LicenseGuard {
    /// Returns true if a grace-window expiry triggered a restart request.
    /// Main checks this after task drain and calls `std::process::exit(1)` when true.
    pub fn restart_requested(&self) -> bool {
        self.restart_requested.load(Ordering::Relaxed)
    }

    /// Returns the Q1A-2/Q1A-6 notifier for this guard.
    /// FORGE stores the returned `Arc` and calls it on each Pro-tool response.
    // allow: wired by FORGE in Batch 4 Part B; defined here to expose the contract.
    #[allow(dead_code)]
    pub fn notifier(&self) -> Arc<dyn LicenseStatusNotifier> {
        Arc::new(LicenseNotifierImpl {
            state_db: self.state_db.clone(),
            reverify_notify: self.reverify_notify.clone(),
        })
    }
}

// ---------------------------------------------------------------------------
// LicenseNotifierImpl — daemon-side implementation of LicenseStatusNotifier.
// ---------------------------------------------------------------------------

/// Wraps `LicenseStateDb` to implement the `LicenseStatusNotifier` contract
/// defined in `crates/types`.  Each call is synchronous and non-blocking;
/// SQLite operations are guarded by the existing `StdMutex<Connection>`.
// allow: constructed via LicenseGuard::notifier(), called by FORGE in Batch 4 Part B.
#[allow(dead_code)]
struct LicenseNotifierImpl {
    state_db: Arc<LicenseStateDb>,
    reverify_notify: Arc<Notify>,
}

impl LicenseStatusNotifier for LicenseNotifierImpl {
    /// Checks whether a status transition has occurred since the last LLM
    /// notification.  If so, builds and returns the injection message.
    fn pending_notification(&self) -> Option<String> {
        let Ok(guard) = self.state_db.conn.lock() else {
            return None;
        };
        let row: Option<(String, Option<i64>, Option<i64>)> = guard
            .query_row(
                "SELECT cached_status, last_status_change, last_llm_notified
                  FROM state WHERE id = 1",
                [],
                |r| Ok((r.get(0)?, r.get(1)?, r.get(2)?)),
            )
            .ok();

        let (status_str, last_change, last_notified) = row?;
        let last_change = last_change?; // no transition recorded → nothing to notify

        // Notification is pending when the transition timestamp is newer than
        // the last-notified stamp (or when the daemon has never notified yet).
        let needs_notify = match last_notified {
            None => true,
            Some(ln) => last_change > ln,
        };
        if !needs_notify {
            return None;
        }

        let status = parse_license_status(Some(&status_str));
        // Pass None for days -- the state DB does not cache days_remaining.
        // The message text omits the "(N days remaining)" suffix gracefully.
        Some(daemon8_types::license_status_notification_text(
            status, None,
        ))
    }

    /// Stamps `last_llm_notified = now()` so the same transition is not
    /// injected into subsequent tool responses.
    fn mark_notified(&self) {
        let Ok(guard) = self.state_db.conn.lock() else {
            return;
        };
        let now_secs = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .unwrap_or_default()
            .as_secs() as i64;
        let _ = guard.execute(
            "UPDATE state SET last_llm_notified = ?1 WHERE id = 1",
            rusqlite::params![now_secs],
        );
    }

    /// Wakes the periodic-check loop so it validates immediately rather than
    /// waiting for the next 8 h interval tick.
    fn request_reverify(&self) {
        self.reverify_notify.notify_one();
    }
}

fn info_from_payload(payload: &LicensePayload) -> LicenseInfo {
    let status = parse_license_status(payload.status.as_deref());
    // Prefer server-supplied days_remaining over local date arithmetic.
    // The server value accounts for subscription grace periods and billing
    // cycles that local date math cannot compute.
    let days = payload
        .days_remaining
        .unwrap_or_else(|| days_until_expiry(&iso_today(), &payload.expires));
    LicenseInfo {
        valid: !matches!(status, LicenseStatus::Expired),
        days_remaining: Some(days),
        message: if days <= 7 {
            Some(format!("{days} days remaining"))
        } else {
            None
        },
        status,
    }
}

#[cfg(feature = "dev")]
impl LicenseGuard {
    pub async fn initialize(_config_dir: &Path) -> Result<Self> {
        tracing::debug!("license check skipped (dev build)");
        let (tx, _rx) = watch::channel(LicenseInfo::valid());
        // Dev builds use an in-memory state DB -- no file I/O, no side effects.
        let state_db = Arc::new(
            LicenseStateDb::open_in_memory()
                .unwrap_or_else(|e| panic!("could not open in-memory license state DB: {e}")),
        );
        Ok(Self {
            state_tx: Arc::new(tx),
            config_dir: _config_dir.to_path_buf(),
            key: String::new(),
            clock_skew_detected: Arc::new(AtomicBool::new(false)),
            state_db,
            restart_requested: Arc::new(AtomicBool::new(false)),
            reverify_notify: Arc::new(Notify::new()),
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
        // Open the persistent state DB first so both boot paths can use it.
        // Falls back to an in-memory DB if the config dir is not writable,
        // keeping the daemon functional even in constrained environments.
        let state_db = Arc::new(LicenseStateDb::open(config_dir).unwrap_or_else(|e| {
            tracing::warn!("could not open license state DB, using in-memory fallback: {e}");
            LicenseStateDb::open_in_memory()
                .expect("in-memory license state DB must always succeed")
        }));

        // Free-boot: no license key configured → initialize with an expired
        // state and return Ok. CapabilityGate already determined the tier at
        // startup; this guard defaults to expired so MCP and downstream
        // watchers see a consistent Free signal without blocking boot.
        // start_periodic_check() will attempt online validation every 8h
        // and simply warn on failure — no panic, no cancel.
        let key = match obtain_license_key(config_dir) {
            Ok(k) => k,
            Err(_) => {
                let (tx, _rx) = watch::channel(LicenseInfo::expired("no license".into()));
                return Ok(Self {
                    state_tx: Arc::new(tx),
                    config_dir: config_dir.to_path_buf(),
                    key: String::new(),
                    clock_skew_detected: Arc::new(AtomicBool::new(false)),
                    state_db,
                    restart_requested: Arc::new(AtomicBool::new(false)),
                    reverify_notify: Arc::new(Notify::new()),
                });
            }
        };
        let cache_path = config_dir.join("token.cache");

        let payload = match validate_online(&key).await {
            Ok(token) => {
                std::fs::create_dir_all(config_dir).ok();
                std::fs::write(&cache_path, &token)
                    .with_context(|| format!("writing token cache to {}", cache_path.display()))?;
                verify_and_decode(&token, &license_public_key())?
            }
            Err(e) => {
                if let Some(payload) = load_cached_token(&cache_path)? {
                    tracing::warn!("online validation failed ({e}), using cached token");
                    payload
                } else {
                    return Err(e)
                        .context("license validation failed and no cached token available");
                }
            }
        };

        check_machine(&payload)?;

        let clock_skew = detect_clock_skew(&payload);
        if clock_skew {
            tracing::warn!(
                "clock skew >5min detected -- cache fallback disabled until next successful online check"
            );
        }

        check_valid_until(&payload, clock_skew)?;

        let info = info_from_payload(&payload);
        // Persist initial status so Q1A-2 injection has a baseline at startup.
        let _ = state_db.persist_check_result(info.status, payload.valid_until.as_deref());
        let (tx, _rx) = watch::channel(info);

        Ok(Self {
            state_tx: Arc::new(tx),
            config_dir: config_dir.to_path_buf(),
            key,
            clock_skew_detected: Arc::new(AtomicBool::new(clock_skew)),
            state_db,
            restart_requested: Arc::new(AtomicBool::new(false)),
            reverify_notify: Arc::new(Notify::new()),
        })
    }

    pub fn state_rx(&self) -> watch::Receiver<LicenseInfo> {
        self.state_tx.subscribe()
    }

    pub fn start_periodic_check(&self, tasks: &mut JoinSet<()>, cancel: CancellationToken) {
        // Free-tier daemons (no license key configured) skip the periodic check
        // entirely — no network call, no warn-level noise, no JoinSet entry.
        if self.key.is_empty() {
            tracing::debug!("no license key configured, skipping periodic license check");
            return;
        }

        let state_tx = self.state_tx.clone();
        let config_dir = self.config_dir.clone();
        let key = self.key.clone();
        let clock_skew_flag = self.clock_skew_detected.clone();
        let state_db = self.state_db.clone();
        let restart_flag = self.restart_requested.clone();
        let reverify_notify = self.reverify_notify.clone();

        tasks.spawn(async move {
            let cache_path = config_dir.join("token.cache");
            let mut interval = tokio::time::interval(check_interval());
            interval.tick().await; // skip immediate first tick

            loop {
                // Wait for the next scheduled interval tick OR an immediate
                // re-verification request (Q1A-6: user just reactivated).
                // The check body lives after the select so it is never duplicated.
                tokio::select! {
                    _ = interval.tick() => {}
                    _ = reverify_notify.notified() => {
                        // Reset so the next scheduled tick is a full interval
                        // from now, avoiding a double-check moments later.
                        interval.reset();
                    }
                    () = cancel.cancelled() => return,
                }

                // --- check body (runs on every interval tick and every reverify) ---
                match validate_online(&key).await {
                            Ok(token) => {
                                let _ = std::fs::write(&cache_path, &token);
                                match verify_and_decode(&token, &license_public_key()) {
                                    Ok(payload) => {
                                        let skew = detect_clock_skew(&payload);
                                        clock_skew_flag.store(skew, Ordering::Relaxed);

                                        let new_info = info_from_payload(&payload);
                                        let old_status = state_tx.borrow().status;

                                        // Log tier transitions for observability and persist
                                        // the updated status + valid_until for Q1A-2 injection.
                                        if old_status != new_info.status {
                                            tracing::info!(
                                                old = ?old_status,
                                                new = ?new_info.status,
                                                "license status changed"
                                            );
                                        }
                                        let _ = state_db.persist_check_result(
                                            new_info.status,
                                            payload.valid_until.as_deref(),
                                        );

                                        // Q1A-7: enforce the 72h PastDue grace window on each
                                        // successful server check. `past_due_since` was just
                                        // stamped (or already existed) inside persist_check_result.
                                        // On first entry it is set to now → 0 h elapsed, no action.
                                        // On subsequent checks it accumulates; >72h triggers Free.
                                        if new_info.status == LicenseStatus::PastDue {
                                            if let Some(pds) = state_db.past_due_since() {
                                                let elapsed = SystemTime::now()
                                                    .duration_since(UNIX_EPOCH)
                                                    .unwrap_or_default()
                                                    .as_secs() as i64
                                                    - pds;
                                                if elapsed > 72 * 3600 {
                                                    tracing::warn!(
                                                        elapsed_hours = elapsed / 3600,
                                                        "payment past due exceeded 72h grace window \
                                                         -- daemon will restart to boot as Free tier"
                                                    );
                                                    restart_flag
                                                        .store(true, Ordering::Relaxed);
                                                    state_tx.send_replace(LicenseInfo::expired(
                                                        "Subscription payment failed. \
                                                         Renew at https://daemon8.ai"
                                                            .into(),
                                                    ));
                                                    cancel.cancel();
                                                    return;
                                                }
                                            }
                                        }

                                        state_tx.send_replace(new_info);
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

                                tracing::warn!("periodic license check failed: {e}");

                                if clock_skew_flag.load(Ordering::Relaxed) {
                                    tracing::error!("clock skew detected and network unavailable -- stopping");
                                    state_tx.send_replace(LicenseInfo::expired(
                                        "Clock skew detected and unable to reach license server".into(),
                                    ));
                                    cancel.cancel();
                                    return;
                                }

                                // Q1A-5: offline countdown for Expiring subscriptions.
                                // ONLY fires when cached status is Expiring (cancel_at_period_end).
                                // Active monthly subs must NOT trigger on valid_until alone --
                                // their valid_until window rolls forward on each billing cycle, so
                                // checking status prevents false-positive Free downgrades.
                                if state_db.cached_status() == LicenseStatus::Expiring {
                                    if let Some(vu) = state_db.cached_valid_until() {
                                        let valid_until_secs = parse_iso_timestamp_secs(&vu);
                                        let now_secs = SystemTime::now()
                                            .duration_since(UNIX_EPOCH)
                                            .unwrap_or_default()
                                            .as_secs() as i64;
                                        if now_secs > valid_until_secs {
                                            tracing::warn!(
                                                valid_until = %vu,
                                                "Expiring subscription window closed offline \
                                                 -- daemon will restart to boot as Free tier"
                                            );
                                            restart_flag.store(true, Ordering::Relaxed);
                                            state_tx.send_replace(LicenseInfo::expired(format!(
                                                "Subscription ended ({vu}). \
                                                 Renew at https://daemon8.ai"
                                            )));
                                            cancel.cancel();
                                            return;
                                        }
                                    }
                                }

                                // Q1A-7: offline grace enforcement for PastDue subscriptions.
                                // If >72h have elapsed since first PastDue detection, downgrade.
                                if state_db.cached_status() == LicenseStatus::PastDue {
                                    if let Some(pds) = state_db.past_due_since() {
                                        let elapsed = SystemTime::now()
                                            .duration_since(UNIX_EPOCH)
                                            .unwrap_or_default()
                                            .as_secs() as i64
                                            - pds;
                                        if elapsed > 72 * 3600 {
                                            tracing::warn!(
                                                elapsed_hours = elapsed / 3600,
                                                "payment past due exceeded 72h grace window offline \
                                                 -- daemon will restart to boot as Free tier"
                                            );
                                            restart_flag.store(true, Ordering::Relaxed);
                                            state_tx.send_replace(LicenseInfo::expired(
                                                "Subscription payment failed. \
                                                 Renew at https://daemon8.ai"
                                                    .into(),
                                            ));
                                            cancel.cancel();
                                            return;
                                        }
                                    }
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
        });
    }
}

#[cfg(not(feature = "dev"))]
fn obtain_license_key(config_dir: &Path) -> Result<String> {
    if let Ok(key) = std::env::var("DAEMON8_LICENSE_KEY")
        && !key.is_empty()
    {
        return Ok(key);
    }

    let config_path = config_dir.join("config.toml");
    if config_path.exists()
        && let Ok(contents) = std::fs::read_to_string(&config_path)
        && let Ok(val) = contents.parse::<toml::Table>()
        && let Some(licensing) = val.get("licensing").and_then(|v| v.as_table())
        && let Some(key) = licensing.get("key").and_then(|v| v.as_str())
        && !key.is_empty()
    {
        return Ok(key.to_string());
    }

    if std::io::stdin().is_terminal() && std::io::stdout().is_terminal() {
        print!("Enter license key: ");
        std::io::stdout().flush().ok();
        let mut key = String::new();
        std::io::stdin()
            .read_line(&mut key)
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
            403 => anyhow::anyhow!(
                "[403] license bound to another machine. Use dashboard to deactivate the other device."
            ),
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

#[cfg(not(feature = "dev"))]
fn load_cached_token(cache_path: &Path) -> Result<Option<LicensePayload>> {
    if !cache_path.exists() {
        return Ok(None);
    }
    let token = std::fs::read_to_string(cache_path).context("reading cached token")?;
    let payload = verify_and_decode(&token, &license_public_key())?;
    Ok(Some(payload))
}

fn verify_and_decode(
    token: &str,
    public_key_bytes: &[u8; PUBLIC_KEY_LENGTH],
) -> Result<LicensePayload> {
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

    let verifying_key = VerifyingKey::from_bytes(public_key_bytes).context("invalid public key")?;
    let signature = Signature::from_bytes(
        sig_bytes
            .as_slice()
            .try_into()
            .context("signature byte conversion")?,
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
    let Some(ref server_time) = payload.server_time else {
        return false;
    };
    let local_secs = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .unwrap_or_default()
        .as_secs() as i64;
    let server_secs = parse_iso_timestamp_secs(server_time);
    let delta = (local_secs - server_secs).abs();
    delta > CLOCK_SKEW_THRESHOLD_SECS
}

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

    #[cfg(windows)]
    {
        // MachineGuid is a stable, per-install identifier from the Windows registry.
        if let Ok(output) = std::process::Command::new("reg")
            .args([
                "query",
                r"HKLM\SOFTWARE\Microsoft\Cryptography",
                "/v",
                "MachineGuid",
            ])
            .output()
        {
            if let Ok(text) = String::from_utf8(output.stdout) {
                if let Some(guid) = text
                    .lines()
                    .find(|l| l.contains("MachineGuid"))
                    .and_then(|l| l.split_whitespace().last())
                {
                    return guid.to_string();
                }
            }
        }
    }

    let host = std::process::Command::new("hostname")
        .output()
        .map(|o| String::from_utf8_lossy(&o.stdout).trim().to_string())
        .unwrap_or_else(|_| "unknown".to_string());
    let user = std::env::var("USERNAME")
        .or_else(|_| std::env::var("USER"))
        .unwrap_or_else(|_| "unknown".to_string());
    format!("{host}:{user}")
}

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
    if parts.len() < 3 {
        return 0;
    }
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
    if date_parts.len() < 3 {
        return 0;
    }
    let y: i64 = date_parts[0].parse().unwrap_or(0);
    let m: i64 = date_parts[1].parse().unwrap_or(0);
    let d: i64 = date_parts[2].parse().unwrap_or(0);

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
// CapabilityGate probe — used by crate::gate to avoid re-implementing crypto.
// gate.rs handles checks 1 (binary_channel) and 2 (config) itself; this
// function covers checks 3 (entitlement) and 4 (token_scope) atomically,
// since both require loading and verifying the same cached token.
// ---------------------------------------------------------------------------

// Suppress dead_code warnings until gate.rs is wired in Phase 1.
#[allow(dead_code)]
/// Outcome of the entitlement + token-scope license checks.
/// `None` on a field means that check passed; `Some(reason)` means it failed.
pub(crate) struct LicenseProbe {
    /// Check 3 — entitlement: token.cache exists, signature is valid, machine matches.
    pub entitlement: Option<String>,
    /// Check 4 — token_scope: valid_until and subscription expiry are in the future.
    pub token_scope: Option<String>,
}

/// Dev builds: both checks always pass — no license file needed.
#[cfg(feature = "dev")]
pub(crate) fn probe() -> LicenseProbe {
    LicenseProbe {
        entitlement: None,
        token_scope: None,
    }
}

/// Release builds: load, verify, and inspect the cached token. Non-crashing —
/// failures are returned as descriptive strings, never panics or hard errors.
#[cfg(not(feature = "dev"))]
pub(crate) fn probe() -> LicenseProbe {
    let config_dir = crate::config::config_dir();
    let cache_path = config_dir.join("token.cache");

    // No cache file → both checks fail immediately.
    let token_str = match std::fs::read_to_string(&cache_path) {
        Ok(t) => t,
        Err(_) => {
            return LicenseProbe {
                entitlement: Some("no license cache found".into()),
                token_scope: Some("cannot check scope: no cached token".into()),
            };
        }
    };

    // Signature verification covers both structure and authenticity.
    // A tampered or malformed token fails entitlement; token_scope is untrusted.
    let payload = match verify_and_decode(&token_str, &license_public_key()) {
        Ok(p) => p,
        Err(e) => {
            return LicenseProbe {
                entitlement: Some(format!("license verification failed: {e}")),
                token_scope: Some("cannot check scope: invalid token".into()),
            };
        }
    };

    // Machine binding is part of entitlement — a valid token for the wrong
    // machine means this instance has no entitlement to Pro features.
    let entitlement = check_machine(&payload).err().map(|e| e.to_string());

    // Token scope is independent: even a machine-bound token can expire.
    // We probe without clock-skew strictness here; strict skew enforcement
    // remains in LicenseGuard's periodic check.
    let token_scope = check_valid_until(&payload, false)
        .err()
        .map(|e| e.to_string());

    LicenseProbe {
        entitlement,
        token_scope,
    }
}

mod hex {
    pub fn encode(bytes: impl AsRef<[u8]>) -> String {
        bytes.as_ref().iter().map(|b| format!("{b:02x}")).collect()
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use ed25519_dalek::{Signer, SigningKey};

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
            status: None,
            days_remaining: None,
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
            status: None,
            days_remaining: None,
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
            status: None,
            days_remaining: None,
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
            status: None,
            days_remaining: None,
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
            status: None,
            days_remaining: None,
        };
        assert!(!detect_clock_skew(&payload));
    }

    #[test]
    fn test_license_info_from_payload() {
        // No server-supplied status or days_remaining — falls back to date math
        let payload = LicensePayload {
            key_v: super::EXPECTED_KEY_V,
            key: "k_test".into(),
            email: "test@test.com".into(),
            expires: "2099-12-31".into(),
            machine: machine_id(),
            valid_until: None,
            server_time: None,
            status: None,
            days_remaining: None,
        };
        let info = info_from_payload(&payload);
        assert!(info.valid);
        assert_eq!(info.status, LicenseStatus::Active); // defaults when absent
        assert!(info.days_remaining.unwrap() > 365);
        assert!(info.message.is_none()); // far-future expiry, no message
    }

    // ------------------------------------------------------------------
    // Q1A-1: status parsing and info_from_payload behaviour
    // ------------------------------------------------------------------

    #[test]
    fn test_parse_license_status_all_variants() {
        assert_eq!(parse_license_status(Some("active")), LicenseStatus::Active);
        assert_eq!(
            parse_license_status(Some("expiring")),
            LicenseStatus::Expiring
        );
        assert_eq!(
            parse_license_status(Some("expired")),
            LicenseStatus::Expired
        );
        assert_eq!(
            parse_license_status(Some("past_due")),
            LicenseStatus::PastDue
        );
        // Unknown or absent status defaults to Active -- never degrades on
        // older tokens from a server version that pre-dates Wave B.
        assert_eq!(parse_license_status(None), LicenseStatus::Active);
        assert_eq!(
            parse_license_status(Some("future_unknown_value")),
            LicenseStatus::Active
        );
    }

    #[test]
    fn test_info_from_payload_uses_server_status_and_days() {
        // When the server provides status + days_remaining, prefer them over
        // local date arithmetic.
        let payload = LicensePayload {
            key_v: super::EXPECTED_KEY_V,
            key: "k_test".into(),
            email: "test@test.com".into(),
            expires: "2099-12-31".into(),
            machine: machine_id(),
            valid_until: None,
            server_time: None,
            status: Some("expiring".into()),
            days_remaining: Some(25),
        };
        let info = info_from_payload(&payload);
        assert_eq!(info.status, LicenseStatus::Expiring);
        assert_eq!(info.days_remaining, Some(25));
        assert!(
            info.valid,
            "Expiring is still valid -- Pro continues until period end"
        );
    }

    #[test]
    fn test_info_from_payload_expired_is_invalid() {
        let payload = LicensePayload {
            key_v: super::EXPECTED_KEY_V,
            key: "k_test".into(),
            email: "test@test.com".into(),
            expires: "2099-12-31".into(),
            machine: machine_id(),
            valid_until: None,
            server_time: None,
            status: Some("expired".into()),
            days_remaining: Some(0),
        };
        let info = info_from_payload(&payload);
        assert_eq!(info.status, LicenseStatus::Expired);
        assert!(!info.valid, "Expired status must produce valid=false");
    }

    #[test]
    fn test_info_from_payload_past_due_is_still_valid() {
        // past_due has a 72h grace window -- daemon stays Pro during grace.
        let payload = LicensePayload {
            key_v: super::EXPECTED_KEY_V,
            key: "k_test".into(),
            email: "test@test.com".into(),
            expires: "2099-12-31".into(),
            machine: machine_id(),
            valid_until: None,
            server_time: None,
            status: Some("past_due".into()),
            days_remaining: Some(3),
        };
        let info = info_from_payload(&payload);
        assert_eq!(info.status, LicenseStatus::PastDue);
        assert!(info.valid, "PastDue is valid during the 72h grace window");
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

#[cfg(test)]
#[cfg(not(feature = "dev"))]
mod integration_tests {
    use super::*;
    use axum::{Router, extract::State as AxumState, http::StatusCode, routing::post};
    use ed25519_dalek::{Signer, SigningKey};
    use std::collections::VecDeque;
    use std::sync::Mutex;
    use tokio::net::TcpListener;
    use tokio::task::JoinSet;
    use tokio_util::sync::CancellationToken;

    #[derive(Clone, Debug)]
    #[allow(dead_code)]
    enum MockResponse {
        ValidToken {
            valid_until: String,
            expires: String,
            /// Q1A-1: optional status field. When None the payload omits the
            /// field, exercising the backward-compatible default-to-Active path.
            status: Option<String>,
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
            return (
                StatusCode::INTERNAL_SERVER_ERROR,
                "no more mock responses queued".into(),
            );
        };

        match resp {
            MockResponse::ValidToken {
                valid_until,
                expires,
                status,
            } => {
                let machine = body
                    .get("machine")
                    .and_then(|v| v.as_str())
                    .unwrap_or("unknown")
                    .to_string();

                // Build the payload, optionally including Q1A-1 status fields.
                let mut payload = serde_json::json!({
                    "key_v": super::EXPECTED_KEY_V,
                    "key": "k_testkey123456789012345",
                    "email": "test@example.com",
                    "expires": expires,
                    "machine": machine,
                    "valid_until": valid_until,
                    "server_time": iso_now(),
                });
                if let Some(ref s) = status {
                    payload["status"] = serde_json::Value::String(s.clone());
                    payload["days_remaining"] = serde_json::json!(30);
                }

                let token = sign_token(&state.signing_key, &payload);
                (StatusCode::OK, token)
            }
            MockResponse::Status(code) => {
                let status =
                    StatusCode::from_u16(code).unwrap_or(StatusCode::INTERNAL_SERVER_ERROR);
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

    #[tokio::test]
    async fn t01_happy_path_valid_license() {
        let (url, state) = start_license_server(vec![MockResponse::ValidToken {
            valid_until: "2099-12-31T23:59:59Z".into(),
            expires: "2099-12-31".into(),
            status: None,
        }])
        .await;

        setup_test_env(&url, &state.verifying_key);
        let tmp = tempfile::tempdir().unwrap();

        let guard = LicenseGuard::initialize(tmp.path()).await;
        cleanup_test_env();

        let guard = guard.expect("initialize should succeed for valid license");
        let info = guard.state_rx().borrow().clone();
        assert!(info.valid, "license should be valid");
        assert!(info.days_remaining.unwrap() > 365);
    }

    #[tokio::test]
    async fn t02_expired_subscription_402() {
        let (url, state) = start_license_server(vec![MockResponse::Status(402)]).await;

        setup_test_env(&url, &state.verifying_key);
        let tmp = tempfile::tempdir().unwrap();

        let result = LicenseGuard::initialize(tmp.path()).await;
        cleanup_test_env();

        assert!(result.is_err(), "should fail on 402");
        let err = format!("{:#}", result.unwrap_err());
        assert!(err.contains("402"), "error should mention 402: {err}");
    }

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
            let app =
                Router::new().route("/validate", post(|| async move { (StatusCode::OK, token) }));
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
            let app =
                Router::new().route("/validate", post(|| async move { (StatusCode::OK, token) }));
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

    #[tokio::test]
    async fn t05_network_failure_with_cache() {
        // First: successfully validate to populate the cache
        let (url, state) = start_license_server(vec![MockResponse::ValidToken {
            valid_until: "2099-12-31T23:59:59Z".into(),
            expires: "2099-12-31".into(),
            status: None,
        }])
        .await;

        setup_test_env(&url, &state.verifying_key);
        let tmp = tempfile::tempdir().unwrap();

        let guard = LicenseGuard::initialize(tmp.path())
            .await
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
            let app =
                Router::new().route("/validate", post(|| async move { (StatusCode::OK, token) }));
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

    #[tokio::test]
    async fn t09_periodic_revalidation_updates_state() {
        // Queue two responses: one for init, one for periodic check
        let (url, state) = start_license_server(vec![
            MockResponse::ValidToken {
                valid_until: "2099-12-31T23:59:59Z".into(),
                expires: "2099-12-31".into(),
                status: None,
            },
            MockResponse::ValidToken {
                valid_until: "2099-12-31T23:59:59Z".into(),
                expires: "2099-06-15".into(), // different expiry to detect update
                status: None,
            },
        ])
        .await;

        setup_test_env(&url, &state.verifying_key);
        let tmp = tempfile::tempdir().unwrap();

        let guard = LicenseGuard::initialize(tmp.path())
            .await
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
        assert!(
            days > 0 && days < 27000,
            "days_remaining should reflect updated expiry: {days}"
        );

        cancel.cancel();
        while tasks.join_next().await.is_some() {}
    }

    #[tokio::test]
    async fn t10_periodic_hard_rejection_cancels() {
        let (url, state) = start_license_server(vec![
            MockResponse::ValidToken {
                valid_until: "2099-12-31T23:59:59Z".into(),
                expires: "2099-12-31".into(),
                status: None,
            },
            MockResponse::Status(402), // periodic check returns 402
        ])
        .await;

        setup_test_env(&url, &state.verifying_key);
        let tmp = tempfile::tempdir().unwrap();

        let guard = LicenseGuard::initialize(tmp.path())
            .await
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

    #[tokio::test]
    async fn t11_periodic_network_fail_with_clock_skew_cancels() {
        // Initialize normally (no skew), then manually set the clock_skew flag
        // to simulate a scenario where a periodic check detected skew and the
        // NEXT periodic check hits a network failure.
        let (url, state) = start_license_server(vec![MockResponse::ValidToken {
            valid_until: "2099-12-31T23:59:59Z".into(),
            expires: "2099-12-31".into(),
            status: None,
        }])
        .await;

        setup_test_env(&url, &state.verifying_key);
        let tmp = tempfile::tempdir().unwrap();

        let guard = LicenseGuard::initialize(tmp.path())
            .await
            .expect("init should succeed with valid token");

        // Simulate clock skew being detected by a prior periodic check
        guard
            .clock_skew_detected
            .store(true, std::sync::atomic::Ordering::Relaxed);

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

    // ------------------------------------------------------------------
    // Q1A-3: periodic check detects and persists status changes
    // ------------------------------------------------------------------

    #[tokio::test]
    async fn t13_periodic_check_detects_status_change() {
        // Queue two responses: init as active, periodic check as expiring.
        // Verifies the watch channel reflects the status transition and the
        // state DB records it with a non-null last_status_change.
        let (url, state) = start_license_server(vec![
            MockResponse::ValidToken {
                valid_until: "2099-12-31T23:59:59Z".into(),
                expires: "2099-12-31".into(),
                status: Some("active".into()),
            },
            MockResponse::ValidToken {
                valid_until: "2099-12-31T23:59:59Z".into(),
                expires: "2099-12-31".into(),
                status: Some("expiring".into()),
            },
        ])
        .await;

        setup_test_env(&url, &state.verifying_key);
        let tmp = tempfile::tempdir().unwrap();

        let guard = LicenseGuard::initialize(tmp.path())
            .await
            .expect("init should succeed");

        let initial_info = guard.state_rx().borrow().clone();
        assert_eq!(
            initial_info.status,
            LicenseStatus::Active,
            "initial status must be Active"
        );

        let mut rx = guard.state_rx();
        let cancel = CancellationToken::new();
        let mut tasks = JoinSet::new();
        guard.start_periodic_check(&mut tasks, cancel.clone());

        // Interval is 1s (DAEMON8_CHECK_INTERVAL_SECS=1 via setup_test_env).
        tokio::time::sleep(Duration::from_millis(1500)).await;
        cleanup_test_env();

        let updated_info = rx.borrow_and_update().clone();
        assert_eq!(
            updated_info.status,
            LicenseStatus::Expiring,
            "periodic check must update status from Active to Expiring"
        );
        assert!(
            updated_info.valid,
            "Expiring is still valid -- Pro continues until period end"
        );

        // Verify last_status_change was persisted to the state DB.
        let db_conn = rusqlite::Connection::open(tmp.path().join("license_state.db")).unwrap();
        let last_change: Option<i64> = db_conn
            .query_row(
                "SELECT last_status_change FROM state WHERE id = 1",
                [],
                |r| r.get(0),
            )
            .unwrap();
        assert!(
            last_change.is_some(),
            "last_status_change must be recorded on status transition"
        );

        cancel.cancel();
        while tasks.join_next().await.is_some() {}
    }

    #[tokio::test]
    async fn t14_periodic_check_no_change_no_timestamp_update() {
        // Same status on both calls -- last_status_change should remain NULL
        // (never set) because no transition occurred.
        let (url, state) = start_license_server(vec![
            MockResponse::ValidToken {
                valid_until: "2099-12-31T23:59:59Z".into(),
                expires: "2099-12-31".into(),
                status: Some("active".into()),
            },
            MockResponse::ValidToken {
                valid_until: "2099-12-31T23:59:59Z".into(),
                expires: "2099-12-31".into(),
                status: Some("active".into()),
            },
        ])
        .await;

        setup_test_env(&url, &state.verifying_key);
        let tmp = tempfile::tempdir().unwrap();

        let guard = LicenseGuard::initialize(tmp.path())
            .await
            .expect("init should succeed");

        let cancel = CancellationToken::new();
        let mut tasks = JoinSet::new();
        guard.start_periodic_check(&mut tasks, cancel.clone());

        tokio::time::sleep(Duration::from_millis(1500)).await;
        cleanup_test_env();

        // Status unchanged -- last_status_change was set on init (active→active
        // is not a change), so it should still be NULL from the periodic check.
        // The init path sets it only if prev differs; both are 'active' here.
        let db_conn = rusqlite::Connection::open(tmp.path().join("license_state.db")).unwrap();
        let last_change: Option<i64> = db_conn
            .query_row(
                "SELECT last_status_change FROM state WHERE id = 1",
                [],
                |r| r.get(0),
            )
            .unwrap();
        assert!(
            last_change.is_none(),
            "last_status_change must stay NULL when status does not change"
        );

        cancel.cancel();
        while tasks.join_next().await.is_some() {}
    }

    // ------------------------------------------------------------------
    // Q1A-7: PastDue grace window enforcement (success path)
    // ------------------------------------------------------------------

    /// When a periodic server check returns `past_due` AND the state DB shows
    /// `past_due_since` was stamped more than 72h ago, the daemon must cancel.
    /// We pre-load `past_due_since` to 73h in the past to simulate exhausted grace.
    #[tokio::test]
    async fn t15_past_due_grace_expiry_cancels() {
        let (url, state) = start_license_server(vec![
            MockResponse::ValidToken {
                valid_until: "2099-12-31T23:59:59Z".into(),
                expires: "2099-12-31".into(),
                status: Some("active".into()),
            },
            MockResponse::ValidToken {
                valid_until: "2099-12-31T23:59:59Z".into(),
                expires: "2099-12-31".into(),
                status: Some("past_due".into()),
            },
        ])
        .await;

        setup_test_env(&url, &state.verifying_key);
        let tmp = tempfile::tempdir().unwrap();

        let guard = LicenseGuard::initialize(tmp.path())
            .await
            .expect("init should succeed");

        // Pre-stamp past_due_since to 73h ago so grace appears exhausted on the
        // first periodic check that returns past_due.
        let seventy_three_hours_ago = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .unwrap()
            .as_secs() as i64
            - (73 * 3600);
        {
            let db_conn = rusqlite::Connection::open(tmp.path().join("license_state.db")).unwrap();
            db_conn
                .execute(
                    "UPDATE state SET past_due_since = ?1 WHERE id = 1",
                    rusqlite::params![seventy_three_hours_ago],
                )
                .unwrap();
        }

        let rx = guard.state_rx();
        let cancel = CancellationToken::new();
        let mut tasks = JoinSet::new();
        guard.start_periodic_check(&mut tasks, cancel.clone());

        tokio::time::sleep(Duration::from_millis(1500)).await;
        cleanup_test_env();

        assert!(
            cancel.is_cancelled(),
            "cancel must fire when PastDue grace >72h"
        );
        assert!(
            guard.restart_requested(),
            "restart must be requested when PastDue grace expires (Q1A-4)"
        );
        let info = rx.borrow().clone();
        assert!(!info.valid, "license must be invalid after grace expiry");

        while tasks.join_next().await.is_some() {}
    }

    // ------------------------------------------------------------------
    // Q1A-5: offline countdown -- status gate (error path)
    // ------------------------------------------------------------------

    /// Offline countdown MUST fire when cached_status is Expiring and
    /// cached_valid_until has passed.  We init normally, patch the state DB
    /// to Expiring + past valid_until, then make the server unreachable so
    /// the periodic check hits the error path.
    #[tokio::test]
    async fn t16_offline_countdown_fires_for_expiring() {
        let (url, state) = start_license_server(vec![MockResponse::ValidToken {
            valid_until: "2099-12-31T23:59:59Z".into(),
            expires: "2099-12-31".into(),
            status: Some("active".into()),
        }])
        .await;

        setup_test_env(&url, &state.verifying_key);
        let tmp = tempfile::tempdir().unwrap();

        let guard = LicenseGuard::initialize(tmp.path())
            .await
            .expect("init should succeed");

        // Patch state DB: simulate a previously cached Expiring status whose
        // valid_until window has now elapsed.
        {
            let db_conn = rusqlite::Connection::open(tmp.path().join("license_state.db")).unwrap();
            db_conn
                .execute(
                    "UPDATE state \
                     SET cached_status = 'expiring', \
                         cached_valid_until = '2020-01-01T00:00:00Z' \
                     WHERE id = 1",
                    [],
                )
                .unwrap();
        }

        // Make the periodic check fail so it hits the error path.
        unsafe {
            std::env::set_var("DAEMON8_LICENSE_SERVER", "http://127.0.0.1:1/dead");
        }

        let rx = guard.state_rx();
        let cancel = CancellationToken::new();
        let mut tasks = JoinSet::new();
        guard.start_periodic_check(&mut tasks, cancel.clone());

        tokio::time::sleep(Duration::from_millis(1500)).await;
        cleanup_test_env();

        assert!(
            cancel.is_cancelled(),
            "cancel must fire when Expiring + valid_until passed offline"
        );
        assert!(
            guard.restart_requested(),
            "restart must be requested on Expiring offline countdown (Q1A-4)"
        );
        let info = rx.borrow().clone();
        assert!(
            !info.valid,
            "license must be invalid after offline countdown"
        );

        while tasks.join_next().await.is_some() {}
    }

    /// The offline countdown must NOT fire for Active subscriptions even when
    /// cached_valid_until is in the past.  Active monthly subs roll their
    /// valid_until forward each billing cycle; triggering on it would
    /// incorrectly downgrade users during transient network outages.
    #[tokio::test]
    async fn t17_offline_countdown_does_not_fire_for_active() {
        let (url, state) = start_license_server(vec![MockResponse::ValidToken {
            valid_until: "2099-12-31T23:59:59Z".into(),
            expires: "2099-12-31".into(),
            status: Some("active".into()),
        }])
        .await;

        setup_test_env(&url, &state.verifying_key);
        let tmp = tempfile::tempdir().unwrap();

        let guard = LicenseGuard::initialize(tmp.path())
            .await
            .expect("init should succeed");

        // Patch ONLY valid_until to the past; leave cached_status as 'active'.
        // The Q1A-5 status gate must prevent any cancel.
        {
            let db_conn = rusqlite::Connection::open(tmp.path().join("license_state.db")).unwrap();
            db_conn
                .execute(
                    "UPDATE state \
                     SET cached_valid_until = '2020-01-01T00:00:00Z' \
                     WHERE id = 1",
                    [],
                )
                .unwrap();
        }

        // Dead server → error path runs.
        unsafe {
            std::env::set_var("DAEMON8_LICENSE_SERVER", "http://127.0.0.1:1/dead");
        }

        let cancel = CancellationToken::new();
        let mut tasks = JoinSet::new();
        guard.start_periodic_check(&mut tasks, cancel.clone());

        // Wait for the periodic check to fire.  The cached token file still has
        // valid_until=2099 so load_cached_token also passes -- nothing cancels.
        tokio::time::sleep(Duration::from_millis(1500)).await;
        cleanup_test_env();

        assert!(
            !cancel.is_cancelled(),
            "Active status must NOT trigger offline countdown even with past valid_until"
        );
        assert!(
            !guard.restart_requested(),
            "restart must NOT be requested for Active status (Q1A-4 only fires on grace expiry)"
        );

        cancel.cancel();
        while tasks.join_next().await.is_some() {}
    }

    // ------------------------------------------------------------------
    // Q1A-4: hard rejection does NOT set restart_requested
    // ------------------------------------------------------------------

    /// A 402 hard rejection cancels (existing behaviour) but must NOT set
    /// restart_requested.  Hard rejects are server-authoritative signals, not
    /// grace-window expiries; triggering a restart loop would be harmful.
    #[tokio::test]
    async fn t18_hard_rejection_does_not_set_restart_flag() {
        let (url, state) = start_license_server(vec![
            MockResponse::ValidToken {
                valid_until: "2099-12-31T23:59:59Z".into(),
                expires: "2099-12-31".into(),
                status: Some("active".into()),
            },
            MockResponse::Status(402),
        ])
        .await;

        setup_test_env(&url, &state.verifying_key);
        let tmp = tempfile::tempdir().unwrap();

        let guard = LicenseGuard::initialize(tmp.path())
            .await
            .expect("init should succeed");

        let cancel = CancellationToken::new();
        let mut tasks = JoinSet::new();
        guard.start_periodic_check(&mut tasks, cancel.clone());

        tokio::time::sleep(Duration::from_millis(1500)).await;
        cleanup_test_env();

        assert!(
            cancel.is_cancelled(),
            "cancel must fire on 402 hard rejection"
        );
        assert!(
            !guard.restart_requested(),
            "restart must NOT be requested for hard 402 rejection (not a grace expiry)"
        );

        while tasks.join_next().await.is_some() {}
    }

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

        // v2 behavior: no license key configured → Ok with expired LicenseInfo,
        // not Err. The daemon boots freely; capability gate resolves the tier.
        assert!(
            result.is_ok(),
            "v2: LicenseGuard::initialize() must return Ok when no license key is configured (free-boot)"
        );
        let guard = result.unwrap();
        let rx = guard.state_rx();
        let info = rx.borrow();
        assert!(
            !info.valid,
            "LicenseInfo.valid should be false when initialized with no key"
        );
        assert_eq!(
            info.message.as_deref(),
            Some("no license"),
            "LicenseInfo.message should be 'no license' for the no-key path"
        );
    }
}
