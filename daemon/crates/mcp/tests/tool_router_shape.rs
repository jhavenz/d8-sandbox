/// V-C: ToolRouter shape verification for tier separation.
///
/// These tests verify the structural guarantee of Phase 2:
///   - Free mode: exactly 6 tools, none of which are Pro tools
///   - Pro mode: exactly 8 tools, all 6 Free + 2 Pro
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
        license_rx,
        sub_tx,
        capability,
        Arc::new(NoopNotifier),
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
    // Belt-and-suspenders: name-presence check on the Free router.
    // Pro tools must not appear at all — not registered, not visible.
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

#[test]
fn free_tool_descriptions_sanitized() {
    let router = DaemonMcp::tool_router();
    let tools = router.list_all();

    let banned_terms = [
        "browser", "Browser", "Chrome", "chrome", "ADB", "adb", "Vega", "vega", "device", "Device",
    ];

    for tool in &tools {
        let desc = tool.description.as_deref().unwrap_or("");
        for term in banned_terms {
            assert!(
                !desc.contains(term),
                "Free tool '{}' description contains banned term '{}'. Description: {:?}",
                tool.name,
                term,
                &desc[..desc.len().min(200)]
            );
        }
    }
}

// =============================================================================
// V8 PARAMETER SCHEMA LEAK — hard assertion across ALL 6 Free tools
//
// Every Free tool's input_schema presented to Free clients must not contain
// any banned token.  tools_for_client() mutates schemars-generated schemas
// for Free mode; this test locks the invariant for the full tool set.
//
// Banned set (16 tokens): capability-implying tokens that must never appear
// in Free-tier parameter descriptions, covering browser CDP, ADB, Vega,
// device surfaces, and Pro-only tool names.
// =============================================================================
#[test]
fn v8_parameter_schema_leak_report() {
    let mcp = make_mcp(CapabilityTier::Free);
    let tools = mcp.tools_for_client();

    let banned = [
        "js_exception",
        "browser:",
        "device:",
        "DevTools",
        "CDP",
        "adb",
        "logcat",
        "debug_act",
        "debug_connect",
        "browser",
        "Browser",
        "Chrome",
        "chrome",
        "ADB",
        "Vega",
        "vega",
    ];

    for tool in &tools {
        let schema_json = serde_json::to_string(&tool.input_schema).unwrap_or_default();
        for token in banned {
            assert!(
                !schema_json.contains(token),
                "Free tool '{}' input_schema contains banned token '{}'. Schema snippet: {}",
                tool.name,
                token,
                &schema_json[..schema_json.len().min(500)]
            );
        }
    }
}

// =============================================================================
// tools_for_client() — tier-distinct description verification
//
// Verifies that DaemonMcp::tools_for_client() applies real tier-specific
// descriptions to debug_observe:
//   - Free: no banned tokens (browser, device, js_exception, etc.)
//   - Pro:  references browser/device/js_exception capabilities
//   - Free != Pro
// =============================================================================
#[test]
fn tools_for_client_produces_tier_distinct_descriptions() {
    // --- Free tier ---
    let free_mcp = make_mcp(CapabilityTier::Free);
    let free_tools = free_mcp.tools_for_client();
    let free_observe = free_tools
        .iter()
        .find(|t| t.name == "debug_observe")
        .expect("debug_observe must be present in Free tools_for_client()");
    let free_desc = free_observe.description.as_deref().unwrap_or("");

    let free_banned = [
        "browser",
        "Browser",
        "device",
        "Device",
        "js_exception",
        "Chrome",
        "chrome",
        "ADB",
        "adb",
        "Vega",
        "vega",
    ];
    for term in free_banned {
        assert!(
            !free_desc.contains(term),
            "Free debug_observe description contains banned term '{}'. Description: {:?}",
            term,
            &free_desc[..free_desc.len().min(300)]
        );
    }

    // --- Pro tier ---
    let pro_mcp = make_mcp(CapabilityTier::Pro);
    let pro_tools = pro_mcp.tools_for_client();
    let pro_observe = pro_tools
        .iter()
        .find(|t| t.name == "debug_observe")
        .expect("debug_observe must be present in Pro tools_for_client()");
    let pro_desc = pro_observe.description.as_deref().unwrap_or("");

    // Pro description must reference browser/device/js_exception capabilities.
    assert!(
        pro_desc.contains("browser")
            || pro_desc.contains("js_exception")
            || pro_desc.contains("device"),
        "Pro debug_observe description must mention browser/device/js_exception capabilities, got: {:?}",
        &pro_desc[..pro_desc.len().min(300)]
    );

    // Belt-and-suspenders: descriptions must differ.
    assert_ne!(
        free_desc, pro_desc,
        "Free and Pro debug_observe descriptions must differ"
    );
}

// =============================================================================
// get_info() instructions tier gating — NF2
//
// Free: instructions must contain NONE of the 17 banned Pro-surface tokens.
// Pro:  instructions must reference debug_act and browser.
// Free != Pro (belt-and-suspenders).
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

    // 17 banned tokens — 10 from the existing description invariant +
    // 7 NF2-specific Pro-surface tokens.
    let banned: &[&str] = &[
        "browser",
        "Browser",
        "Chrome",
        "chrome",
        "ADB",
        "adb",
        "Vega",
        "vega",
        "device",
        "Device",
        "debug_act",
        "DevTools",
        "console output",
        "network traffic",
        "screenshot",
        "inject CSS",
        "inspect DOM",
    ];

    for token in banned {
        assert!(
            !free_text.contains(token),
            "Free instructions leaked Pro token '{token}'. Snippet: {:?}",
            &free_text[..free_text.len().min(300)]
        );
    }

    // Pro instructions must reference browser and debug_act capabilities.
    assert!(
        pro_text.contains("debug_act"),
        "Pro instructions must mention debug_act. Got: {:?}",
        &pro_text[..pro_text.len().min(300)]
    );
    assert!(
        pro_text.contains("browser"),
        "Pro instructions must mention browser. Got: {:?}",
        &pro_text[..pro_text.len().min(300)]
    );

    // Belt-and-suspenders: blobs must differ.
    assert_ne!(free_text, pro_text, "Free and Pro instructions must differ");
}

// =============================================================================
// debug_connections tier gating
//
// Free: browser key must be ABSENT from connections_json().
// Pro:  browser key must be PRESENT in connections_json().
// =============================================================================
#[test]
fn debug_connections_browser_key_tier_gated() {
    // --- Free tier: no browser key ---
    let free_mcp = make_mcp(CapabilityTier::Free);
    let free_raw = free_mcp.connections_json();
    let free_val: serde_json::Value =
        serde_json::from_str(&free_raw).expect("connections_json must return valid JSON");
    assert!(
        free_val.get("browser").is_none(),
        "Free connections_json must NOT contain 'browser' key. Got: {free_val}"
    );

    // --- Pro tier: browser key present ---
    let pro_mcp = make_mcp(CapabilityTier::Pro);
    let pro_raw = pro_mcp.connections_json();
    let pro_val: serde_json::Value =
        serde_json::from_str(&pro_raw).expect("connections_json must return valid JSON");
    assert!(
        pro_val.get("browser").is_some(),
        "Pro connections_json must contain 'browser' key. Got: {pro_val}"
    );
}
