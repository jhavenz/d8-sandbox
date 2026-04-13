use std::collections::HashMap;
use std::fmt;
use std::time::{SystemTime, UNIX_EPOCH};

use rmcp::schemars;
use schemars::JsonSchema;
use serde::{Deserialize, Serialize};

#[derive(
    Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Hash, Serialize, Deserialize, JsonSchema,
)]
#[serde(rename_all = "snake_case")]
pub enum Severity {
    Trace,
    Debug,
    Info,
    Warn,
    Error,
}

impl Severity {
    pub fn level(self) -> u8 {
        match self {
            Self::Trace => 0,
            Self::Debug => 1,
            Self::Info => 2,
            Self::Warn => 3,
            Self::Error => 4,
        }
    }
}

impl fmt::Display for Severity {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        let s = match self {
            Self::Trace => "trace",
            Self::Debug => "debug",
            Self::Info => "info",
            Self::Warn => "warn",
            Self::Error => "error",
        };
        f.write_str(s)
    }
}

impl std::str::FromStr for Severity {
    type Err = String;

    fn from_str(s: &str) -> Result<Self, Self::Err> {
        match s.to_ascii_lowercase().as_str() {
            "trace" => Ok(Self::Trace),
            "debug" => Ok(Self::Debug),
            "info" => Ok(Self::Info),
            "warn" => Ok(Self::Warn),
            "error" => Ok(Self::Error),
            other => Err(format!("unknown severity: {other}")),
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "snake_case", tag = "type")]
pub enum Origin {
    Application {
        name: String,
    },
    Browser {
        tab_id: String,
        url: String,
    },
    Device {
        serial: String,
        platform: DevicePlatform,
    },
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum DevicePlatform {
    #[default]
    Android,
    Vega,
}

/// Enum discriminant without payload — use for filtering/matching without carrying variant data.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize, JsonSchema)]
#[serde(rename_all = "snake_case")]
pub enum ObservationKindTag {
    Log,
    Query,
    HttpExchange,
    Exception,
    StateSnapshot,
    Metric,
    Custom,
    JsException,
    Lifecycle,
}

impl fmt::Display for ObservationKindTag {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        let s = match self {
            Self::Log => "log",
            Self::Query => "query",
            Self::HttpExchange => "http_exchange",
            Self::Exception => "exception",
            Self::StateSnapshot => "state_snapshot",
            Self::Metric => "metric",
            Self::Custom => "custom",
            Self::JsException => "js_exception",
            Self::Lifecycle => "lifecycle",
        };
        f.write_str(s)
    }
}

impl std::str::FromStr for ObservationKindTag {
    type Err = String;

    fn from_str(s: &str) -> Result<Self, Self::Err> {
        match s.to_ascii_lowercase().as_str() {
            "log" => Ok(Self::Log),
            "query" => Ok(Self::Query),
            "http_exchange" => Ok(Self::HttpExchange),
            "exception" => Ok(Self::Exception),
            "state_snapshot" => Ok(Self::StateSnapshot),
            "metric" => Ok(Self::Metric),
            "custom" => Ok(Self::Custom),
            "js_exception" => Ok(Self::JsException),
            "lifecycle" => Ok(Self::Lifecycle),
            other => Err(format!("unknown observation kind: {other}")),
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "snake_case", tag = "type")]
pub enum ObservationKind {
    Log,
    Query {
        sql: String,
        duration_ms: f64,
    },
    HttpExchange {
        method: String,
        url: String,
        status: Option<u16>,
        duration_ms: Option<f64>,
    },
    Exception {
        message: String,
        trace: Option<String>,
    },
    StateSnapshot {
        label: String,
    },
    Metric {
        name: String,
        value: f64,
    },
    Custom {
        channel: String,
    },
    JsException {
        message: String,
        line: Option<u32>,
        column: Option<u32>,
    },
    Lifecycle {
        event_name: String,
        frame_id: String,
    },
}

impl ObservationKind {
    pub fn tag(&self) -> ObservationKindTag {
        match self {
            Self::Log => ObservationKindTag::Log,
            Self::Query { .. } => ObservationKindTag::Query,
            Self::HttpExchange { .. } => ObservationKindTag::HttpExchange,
            Self::Exception { .. } => ObservationKindTag::Exception,
            Self::StateSnapshot { .. } => ObservationKindTag::StateSnapshot,
            Self::Metric { .. } => ObservationKindTag::Metric,
            Self::Custom { .. } => ObservationKindTag::Custom,
            Self::JsException { .. } => ObservationKindTag::JsException,
            Self::Lifecycle { .. } => ObservationKindTag::Lifecycle,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SourceLocation {
    pub file: String,
    pub line: u32,
    pub function: Option<String>,
}

// ---------------------------------------------------------------------------
// Capability gate types -- additive, never modify existing shapes above.
// ---------------------------------------------------------------------------

/// Which feature set this daemon instance can access.
/// Computed once at startup from CapabilityGate and shared via Arc<Capability>.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum CapabilityTier {
    Free,
    Pro,
}

/// Records why one specific gate check voted Free rather than Pro.
/// `check` is a well-known compile-time label; `reason` is runtime detail.
#[derive(Debug, Clone, Serialize)]
pub struct GateFailure {
    pub check: GateCheck,
    pub reason: String,
}

/// Which specific gate evaluation voted Free rather than Pro.
/// Snake-case serialization matches the existing wire format exactly.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "snake_case")]
pub enum GateCheck {
    BinaryChannel,
    Config,
    Entitlement,
    TokenScope,
    TokenTier,
}

impl fmt::Display for GateCheck {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        let s = match self {
            Self::BinaryChannel => "binary_channel",
            Self::Config => "config",
            Self::Entitlement => "entitlement",
            Self::TokenScope => "token_scope",
            Self::TokenTier => "token_tier",
        };
        f.write_str(s)
    }
}

/// The resolved capability set for this daemon instance.
/// Shared across the daemon lifetime via `Arc<Capability>`.
/// Aggregation is pessimistic: any failing check lands tier at Free.
#[derive(Debug, Clone, Serialize)]
pub struct Capability {
    pub tier: CapabilityTier,
    /// Non-empty when `tier == Free`; explains which checks failed and why.
    /// Downstream code (WARDEN spawn gates, FORGE tool registration) reads
    /// this to emit useful `ProRequired` errors without re-running checks.
    pub reasons: Vec<GateFailure>,
}

impl Capability {
    pub fn is_pro(&self) -> bool {
        self.tier == CapabilityTier::Pro
    }
}

/// Returned by Pro-gated operations when `Capability::tier == Free`.
/// `code` and `source` are compile-time constants; `message` and `feature`
/// are populated by the caller with runtime context.
///
/// Valid `source` values: "chrome" | "adb" | "mcp_tool"
/// Valid `code` values:   "pro_required"
#[derive(Debug, Clone, Serialize)]
pub struct ProRequired {
    pub code: &'static str,
    pub message: String,
    pub feature: String,
    /// Identifies which subsystem requires Pro: "chrome" | "adb" | "mcp_tool".
    pub source: &'static str,
}

/// Monotonic sequence number. "I've seen everything up to this ID."
#[derive(
    Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Serialize, Deserialize, JsonSchema,
)]
pub struct Checkpoint(pub u64);

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Observation {
    pub id: u64,
    pub origin: Origin,
    pub kind: ObservationKind,
    pub data: serde_json::Value,
    pub severity: Severity,
    pub source_location: Option<SourceLocation>,
    pub timestamp_ns: u64,
}

impl Observation {
    /// Build a new observation. `id` starts at 0 (the store assigns the real
    /// monotonic sequence on insert) and `timestamp_ns` is captured from the
    /// system clock at call time.
    pub fn new(
        origin: Origin,
        kind: ObservationKind,
        data: serde_json::Value,
        severity: Severity,
        source_location: Option<SourceLocation>,
    ) -> Self {
        let timestamp_ns = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .expect("system clock before UNIX epoch")
            .as_nanos() as u64;

        Self {
            id: 0,
            origin,
            kind,
            data,
            severity,
            source_location,
            timestamp_ns,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
#[serde(rename_all = "snake_case")]
pub enum OriginPattern {
    AnyApplication,
    ApplicationNamed(String),
    AnyBrowser,
    BrowserTab(String),
    AnyDevice,
    DeviceSerial(String),
}

#[derive(Debug, Clone, Default, Serialize, Deserialize, JsonSchema)]
pub struct Filter {
    pub kinds: Option<Vec<ObservationKindTag>>,
    pub severity_min: Option<Severity>,
    pub origins: Option<Vec<OriginPattern>>,
    pub text_match: Option<String>,
    pub since: Option<Checkpoint>,
    pub limit: Option<usize>,
}

impl Filter {
    pub fn matches(&self, obs: &Observation) -> bool {
        if let Some(ref cp) = self.since
            && obs.id <= cp.0
        {
            return false;
        }

        if let Some(min) = self.severity_min
            && obs.severity.level() < min.level()
        {
            return false;
        }

        if let Some(ref kinds) = self.kinds
            && !kinds.is_empty()
            && !kinds.contains(&obs.kind.tag())
        {
            return false;
        }

        if let Some(ref origins) = self.origins
            && !origins.is_empty()
            && !origins.iter().any(|p| p.matches(&obs.origin))
        {
            return false;
        }

        if let Some(ref text) = self.text_match {
            let haystack = obs.data.to_string().to_ascii_lowercase();
            if !haystack.contains(&text.to_ascii_lowercase()) {
                return false;
            }
        }

        true
    }
}

impl OriginPattern {
    pub fn matches(&self, origin: &Origin) -> bool {
        match self {
            Self::AnyApplication => matches!(origin, Origin::Application { .. }),
            Self::ApplicationNamed(name) => {
                matches!(origin, Origin::Application { name: n } if n == name)
            }
            Self::AnyBrowser => matches!(origin, Origin::Browser { .. }),
            Self::BrowserTab(tab_id) => {
                matches!(origin, Origin::Browser { tab_id: t, .. } if t == tab_id)
            }
            Self::AnyDevice => matches!(origin, Origin::Device { .. }),
            Self::DeviceSerial(serial) => {
                matches!(origin, Origin::Device { serial: s, .. } if s == serial)
            }
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SliceSummary {
    pub total: usize,
    pub counts_by_kind: HashMap<String, usize>,
    pub counts_by_severity: HashMap<String, usize>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct StateSlice {
    pub observations: Vec<Observation>,
    pub checkpoint: Checkpoint,
    pub summary: SliceSummary,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum HealthStatus {
    Ok,
    ErrorsDetected,
    NoSources,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum ConnectionKind {
    Application,
    Browser,
    Device,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ConnectionInfo {
    pub id: String,
    pub kind: ConnectionKind,
    pub name: String,
    pub observation_count: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RuntimeSummary {
    pub observation_count: u64,
    pub error_count_last_60s: u64,
    pub active_channels: Vec<String>,
    pub connections: Vec<ConnectionInfo>,
    pub health: HealthStatus,
}

/// Subscription status from the license server, carried in the signed token payload.
///
/// Parsed on each successful verification check and stored in [`LicenseInfo`] so
/// the MCP layer and daemon main can observe tier transitions without re-contacting
/// the server. Defaults to [`Active`][LicenseStatus::Active] when no server-supplied
/// status is available (dev builds, first boot before the initial check, tokens from
/// older server versions that pre-date Wave B).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum LicenseStatus {
    /// Subscription active and in good standing.
    #[default]
    Active,
    /// Subscription set to cancel at period end (`cancel_at_period_end`).
    /// Pro features continue until the billing period boundary.
    Expiring,
    /// Subscription has lapsed. Daemon must downgrade to Free tier after
    /// any applicable grace window expires.
    Expired,
    /// Payment failed. A 72-hour grace window applies before downgrade.
    PastDue,
}

#[derive(Debug, Clone)]
pub struct LicenseInfo {
    pub valid: bool,
    pub days_remaining: Option<i64>,
    pub message: Option<String>,
    /// Subscription status from the most recent successful server check.
    /// Defaults to [`LicenseStatus::Active`] when no check has completed yet.
    pub status: LicenseStatus,
}

impl LicenseInfo {
    pub fn valid() -> Self {
        Self {
            valid: true,
            days_remaining: None,
            message: None,
            status: LicenseStatus::Active,
        }
    }

    pub fn expired(msg: String) -> Self {
        Self {
            valid: false,
            days_remaining: Some(0),
            message: Some(msg),
            status: LicenseStatus::Expired,
        }
    }
}

// ---------------------------------------------------------------------------
// LicenseStatusNotifier — Q1A-2 / Q1A-6 injection interface.
// Defined here so crates/mcp (FORGE) can import it without depending on
// crates/daemon (which would create a circular dependency).
// ---------------------------------------------------------------------------

/// Generates the notification text to inject into a Pro tool response when a
/// license status transition has occurred since the LLM was last notified.
///
/// Returns `None` only when `status == Active` AND the caller knows this is a
/// steady-state Active (no pending transition). When a transition TO Active has
/// just occurred (reactivation), callers should pass `Active` and the message
/// will confirm reactivation.
pub fn license_status_notification_text(status: LicenseStatus, days: Option<i64>) -> String {
    match status {
        LicenseStatus::Active => {
            "Your Daemon8 Pro subscription is now active. All Pro features are available.".into()
        }
        LicenseStatus::Expiring => format!(
            "Your Daemon8 subscription is set to cancel at period end{}. \
             Pro features remain active until then. Renew at https://daemon8.ai",
            days.map(|d| format!(" ({d} days remaining)"))
                .unwrap_or_default()
        ),
        LicenseStatus::Expired => "Your Daemon8 subscription has expired. \
             Pro features are no longer available. Renew at https://daemon8.ai"
            .into(),
        LicenseStatus::PastDue => "Your Daemon8 subscription payment failed. \
             Update your payment method at https://daemon8.ai \
             to avoid service interruption."
            .into(),
    }
}

// ---------------------------------------------------------------------------
// ToolCallCounters — tracks MCP tool invocation frequency and daemon uptime.
// Lives here so both crates/mcp and crates/daemon can reference it without
// introducing a circular dependency.
// ---------------------------------------------------------------------------

pub struct ToolCallCounters {
    counts: std::sync::Mutex<HashMap<String, u64>>,
    started_at: std::time::Instant,
}

impl Default for ToolCallCounters {
    fn default() -> Self {
        Self::new()
    }
}

impl std::fmt::Debug for ToolCallCounters {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        let count = self.counts.lock().map(|m| m.len()).unwrap_or(0);
        f.debug_struct("ToolCallCounters")
            .field("distinct_tools", &count)
            .field("uptime_hours", &self.uptime_hours())
            .finish()
    }
}

impl ToolCallCounters {
    pub fn new() -> Self {
        Self {
            counts: std::sync::Mutex::new(HashMap::new()),
            started_at: std::time::Instant::now(),
        }
    }

    pub fn increment(&self, tool_name: &str) {
        let mut m = match self.counts.lock() {
            Ok(g) => g,
            Err(e) => e.into_inner(),
        };
        if let Some(count) = m.get_mut(tool_name) {
            *count += 1;
        } else {
            m.insert(tool_name.to_owned(), 1);
        }
    }

    /// Drain all counters, returning bucketed strings and resetting to zero.
    /// Buckets: "1-20", "21-100", "100+". Tools with zero calls are omitted.
    pub fn drain_and_bucket(&self) -> HashMap<String, &'static str> {
        let mut m = match self.counts.lock() {
            Ok(g) => g,
            Err(e) => e.into_inner(),
        };
        let result = m
            .iter()
            .filter(|(_, v)| **v > 0)
            .map(|(k, v)| {
                let bucket = match *v {
                    1..=20 => "1-20",
                    21..=100 => "21-100",
                    _ => "100+",
                };
                (k.clone(), bucket)
            })
            .collect();
        m.clear();
        result
    }

    /// Elapsed hours since daemon start, rounded to one decimal place.
    pub fn uptime_hours(&self) -> f64 {
        let secs = self.started_at.elapsed().as_secs_f64();
        (secs / 3600.0 * 10.0).round() / 10.0
    }
}

/// Interface for injecting license status notifications into MCP tool responses.
///
/// # Ownership
/// - Trait defined here (`crates/types`) so both `crates/daemon` and `crates/mcp`
///   can reference it without a circular dependency.
/// - Implementation: `crates/daemon::license::LicenseNotifierImpl`
/// - Consumer: `crates/mcp` (FORGE wires it in Batch 4 Part B)
///
/// # Protocol (Q1A-2)
/// FORGE calls `pending_notification()` on each Pro-tool response.  If `Some(msg)`
/// is returned, the message is appended to the response and `mark_notified()` is
/// called immediately after.  This guarantees exactly-once delivery per transition.
///
/// # Reverification (Q1A-6)
/// When FORGE detects that a license has transitioned toward Active (user just
/// renewed via the dashboard), it calls `request_reverify()`.  The daemon's
/// periodic-check loop wakes immediately and re-validates, so the watch channel
/// and CapabilityGate reflect the new tier without waiting for the 8 h interval.
pub trait LicenseStatusNotifier: Send + Sync {
    /// Returns a notification message if a status transition has occurred since
    /// the last LLM notification, or `None` if no injection is needed.
    ///
    /// Condition: `last_status_change IS NOT NULL AND
    ///   (last_llm_notified IS NULL OR last_status_change > last_llm_notified)`
    fn pending_notification(&self) -> Option<String>;

    /// Stamps `last_llm_notified = now()` in the state DB.  Called immediately
    /// after the notification message has been appended to a tool response.
    fn mark_notified(&self);

    /// Signals the periodic-check loop to run an immediate re-verification.
    /// Called when FORGE detects a reactivation event (expired/past_due → active).
    fn request_reverify(&self);
}
