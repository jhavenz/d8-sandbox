/// V-C: ToolRouter shape verification for tier separation.
///
/// These tests verify the structural guarantee:
///   - Free mode: exactly 6 tools, none of which are Pro tools
///   - Pro mode: exactly 8 tools, all 6 Free + 2 Pro
///   - Both tiers see full observation capabilities (browser, device, app)
///   - Only debug_act and debug_connect are Pro-gated
///
/// Tests run without a live daemon — they inspect the ToolRouter
/// directly via DaemonMcp::tool_router() and DaemonMcp::pro_tool_router().
use std::sync::Arc;

use daemon8_chrome::ConnectionState;
use daemon8_mcp::DaemonMcp;
use daemon8_store::MemoryStore;
use daemon8_types::{Capability, CapabilityTier, LicenseInfo, LicenseStatusNotifier};

/// No-op notifier for tests: no DB, no state, notification never pending.
struct NoopNotifier;
impl LicenseStatusNotifier for NoopNotifier {
    fn pending_notification(&self) -> Option<String> {
        None
    }
    fn mark_notified(&self) {}
    fn request_reverify(&self) {}
}

// The 6 tools that must always be present in Free mode.
const FREE_TOOLS: [&str; 6] = [
    "debug_observe",
    "debug_summary",
    "debug_checkpoint",
    "debug_connections",
    "debug_ingest",
    "debug_subscribe",
];

// The 2 tools that must ONLY appear in Pro mode.
const PRO_ONLY_TOOLS: [&str; 2] = ["debug_act", "debug_connect"];

fn tool_names(router: &rmcp::handler::server::router::tool::ToolRouter<DaemonMcp>) -> Vec<String> {
    router
        .list_all()
        .iter()
        .map(|t| t.name.to_string())
        .collect()
}

/// Shared fixture: build a DaemonMcp instance for the given tier.
/// No live daemon required — channels are disconnected.
fn make_mcp(tier: CapabilityTier) -> DaemonMcp {
    let store = Arc::new(MemoryStore::new());
    let (obs_tx, _) = tokio::sync::mpsc::unbounded_channel();
    let (chrome_tx, _) = tokio::sync::mpsc::unbounded_channel();
    let (_, chrome_state_rx) = tokio::sync::watch::channel(ConnectionState::Disconnected);
    let (_license_tx, license_rx) = tokio::sync::watch::channel(LicenseInfo::valid());
    let (sub_tx, _) = tokio::sync::watch::channel(None);
    let sub_tx = Arc::new(sub_tx);
    let capability = Arc::new(Capability {
        tier,
        reasons: vec![],
    });
    DaemonMcp::new(
        store,
        obs_tx,
        chrome_tx,
        chrome_state_rx,
        None,
        None,
        std::env::temp_dir().join("daemon8-test-screenshots"),
        license_rx,
        sub_tx,
        capability,
        Arc::new(NoopNotifier),
        Arc::new(daemon8_types::ToolCallCounters::new()),
    )
}

#[test]
fn free_mode_router_has_exactly_six_tools() {
    let router = DaemonMcp::tool_router();
    let names = tool_names(&router);

    assert_eq!(
        names.len(),
        6,
        "Free router must have exactly 6 tools, got {}: {:?}",
        names.len(),
        names
    );

    for expected in FREE_TOOLS {
        assert!(
            names.iter().any(|n| n == expected),
            "Free router missing expected tool '{}'. Present: {:?}",
            expected,
            names
        );
    }

    for pro_tool in PRO_ONLY_TOOLS {
        assert!(
            !names.iter().any(|n| n == pro_tool),
            "Free router must NOT contain Pro tool '{}'. Present: {:?}",
            pro_tool,
            names
        );
    }
}

#[test]
fn pro_mode_router_has_exactly_eight_tools() {
    let router = DaemonMcp::tool_router() + DaemonMcp::pro_tool_router();
    let names = tool_names(&router);

    assert_eq!(
        names.len(),
        8,
        "Pro router must have exactly 8 tools, got {}: {:?}",
        names.len(),
        names
    );

    for expected in FREE_TOOLS {
        assert!(
            names.iter().any(|n| n == expected),
            "Pro router missing Free tool '{}'. Present: {:?}",
            expected,
            names
        );
    }

    for pro_tool in PRO_ONLY_TOOLS {
        assert!(
            names.iter().any(|n| n == pro_tool),
            "Pro router missing Pro tool '{}'. Present: {:?}",
            pro_tool,
            names
        );
    }
}

#[test]
fn pro_tools_absent_from_free_router_by_name() {
    let router = DaemonMcp::tool_router();
    let names = tool_names(&router);

    assert!(
        !names.iter().any(|n| n == "debug_act"),
        "debug_act must be absent from Free router (not registered, not visible)"
    );
    assert!(
        !names.iter().any(|n| n == "debug_connect"),
        "debug_connect must be absent from Free router (not registered, not visible)"
    );
}

// =============================================================================
// Both tiers see full observation descriptions (browser, device, js_exception)
//
// The old model sanitized Free descriptions to hide browser/device tokens.
// Now both tiers get identical full-capability observe descriptions.
// =============================================================================
#[test]
fn both_tiers_see_full_observe_description() {
    let free_mcp = make_mcp(CapabilityTier::Free);
    let pro_mcp = make_mcp(CapabilityTier::Pro);

    let free_tools = free_mcp.tools_for_client();
    let pro_tools = pro_mcp.tools_for_client();

    let free_observe = free_tools
        .iter()
        .find(|t| t.name == "debug_observe")
        .expect("debug_observe must be present in Free tools_for_client()");
    let pro_observe = pro_tools
        .iter()
        .find(|t| t.name == "debug_observe")
        .expect("debug_observe must be present in Pro tools_for_client()");

    let free_desc = free_observe.description.as_deref().unwrap_or("");
    let pro_desc = pro_observe.description.as_deref().unwrap_or("");

    // Both tiers must mention browser, device, and js_exception.
    for term in ["browser", "device", "js_exception"] {
        assert!(
            free_desc.contains(term),
            "Free debug_observe description must contain '{term}'. Got: {:?}",
            &free_desc[..free_desc.len().min(300)]
        );
        assert!(
            pro_desc.contains(term),
            "Pro debug_observe description must contain '{term}'. Got: {:?}",
            &pro_desc[..pro_desc.len().min(300)]
        );
    }

    // Descriptions are identical -- no tier-specific mutations.
    assert_eq!(
        free_desc, pro_desc,
        "Free and Pro debug_observe descriptions must be identical"
    );
}

// =============================================================================
// get_info() instructions tier gating
//
// Both tiers mention browser/device observation. Only Pro mentions debug_act.
// Free != Pro (Pro adds command surface instructions).
// =============================================================================
#[test]
fn get_info_instructions_tier_distinct() {
    use rmcp::ServerHandler as _;

    let free_mcp = make_mcp(CapabilityTier::Free);
    let pro_mcp = make_mcp(CapabilityTier::Pro);

    let free_text = free_mcp
        .get_info()
        .instructions
        .as_deref()
        .unwrap_or("")
        .to_string();
    let pro_text = pro_mcp
        .get_info()
        .instructions
        .as_deref()
        .unwrap_or("")
        .to_string();

    // Both tiers must mention browser observation capabilities.
    assert!(
        free_text.contains("browser"),
        "Free instructions must mention browser. Got: {:?}",
        &free_text[..free_text.len().min(300)]
    );
    assert!(
        pro_text.contains("browser"),
        "Pro instructions must mention browser. Got: {:?}",
        &pro_text[..pro_text.len().min(300)]
    );

    // Free must NOT mention debug_act (Pro-only command surface).
    assert!(
        !free_text.contains("debug_act"),
        "Free instructions must NOT mention debug_act. Got: {:?}",
        &free_text[..free_text.len().min(300)]
    );

    // Pro must mention debug_act.
    assert!(
        pro_text.contains("debug_act"),
        "Pro instructions must mention debug_act. Got: {:?}",
        &pro_text[..pro_text.len().min(300)]
    );

    // Instructions must differ (Pro adds command surface).
    assert_ne!(free_text, pro_text, "Free and Pro instructions must differ");
}

// =============================================================================
// debug_connections: both tiers see browser key
// =============================================================================
#[test]
fn debug_connections_browser_key_visible_both_tiers() {
    let free_mcp = make_mcp(CapabilityTier::Free);
    let free_raw = free_mcp.connections_json();
    let free_val: serde_json::Value =
        serde_json::from_str(&free_raw).expect("connections_json must return valid JSON");
    assert!(
        free_val.get("browser").is_some(),
        "Free connections_json must contain 'browser' key. Got: {free_val}"
    );

    let pro_mcp = make_mcp(CapabilityTier::Pro);
    let pro_raw = pro_mcp.connections_json();
    let pro_val: serde_json::Value =
        serde_json::from_str(&pro_raw).expect("connections_json must return valid JSON");
    assert!(
        pro_val.get("browser").is_some(),
        "Pro connections_json must contain 'browser' key. Got: {pro_val}"
    );
}
