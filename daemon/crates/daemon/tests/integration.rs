// Integration tests that exercise cross-feature interactions.
// Each test spins up the actual Axum server stack (ingest + API) backed by
// a real SQLite store, then exercises the pipeline end-to-end.

use std::sync::Arc;
use std::time::Duration;

use serde_json::{Value, json};
use tokio::net::TcpListener;
use tokio::sync::{broadcast, mpsc};

use daemon8_store::{MemoryStore, SqliteStore, StateModel};
use daemon8_types::{Capability, CapabilityTier, LicenseInfo, LicenseStatusNotifier, Observation};

/// No-op notifier for integration tests: no DB, notification never pending.
struct NoopNotifier;
impl LicenseStatusNotifier for NoopNotifier {
    fn pending_notification(&self) -> Option<String> {
        None
    }
    fn mark_notified(&self) {}
    fn request_reverify(&self) {}
}

// Spin up the full HTTP stack (ingest + api) on a random port.
// Returns the base URL and a cancellation handle.
async fn start_server(
    store: Arc<dyn StateModel>,
) -> (
    String,
    mpsc::UnboundedSender<Observation>,
    tokio::task::JoinHandle<()>,
) {
    let (obs_tx, mut obs_rx) = mpsc::unbounded_channel::<Observation>();
    let (broadcast_tx, _) = broadcast::channel::<String>(100);
    let (chrome_cmd_tx, _) = mpsc::unbounded_channel();

    let store_for_writer = store.clone();
    let btx = broadcast_tx.clone();
    // Store writer task
    tokio::spawn(async move {
        while let Some(obs) = obs_rx.recv().await {
            let json = serde_json::to_string(&obs).unwrap_or_default();
            if store_for_writer.insert(obs).is_ok() {
                let _ = btx.send(json);
            }
        }
    });

    let api_state = daemon8_api::ApiState {
        store,
        stream_tx: broadcast_tx,
        chrome_cmd_tx,
    };

    let app =
        daemon8_ingest::ingest_router(obs_tx.clone()).merge(daemon8_api::api_router(api_state));

    let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
    let port = listener.local_addr().unwrap().port();
    let base = format!("http://127.0.0.1:{port}");

    let handle = tokio::spawn(async move {
        axum::serve(listener, app).await.unwrap();
    });

    // Give the server a moment to start
    tokio::time::sleep(Duration::from_millis(50)).await;

    (base, obs_tx, handle)
}

// -----------------------------------------------------------------------
// Ingest → Store → Query API (the core pipeline)
// -----------------------------------------------------------------------

#[tokio::test]
async fn ingest_to_query_pipeline() {
    let store: Arc<dyn StateModel> = Arc::new(MemoryStore::new());
    let (base, _tx, _handle) = start_server(store).await;

    // Ingest an exception
    let resp = reqwest::Client::new()
        .post(format!("{base}/ingest"))
        .json(&json!({
            "kind": "exception",
            "data": {"message": "null pointer"},
            "severity": "error",
            "app": "test-app"
        }))
        .send()
        .await
        .unwrap();
    assert_eq!(resp.status(), 202);

    // Ingest a query
    let resp = reqwest::Client::new()
        .post(format!("{base}/ingest"))
        .json(&json!({
            "kind": "query",
            "data": {"sql": "SELECT 1", "duration_ms": 5.0},
            "severity": "info",
            "app": "test-app"
        }))
        .send()
        .await
        .unwrap();
    assert_eq!(resp.status(), 202);

    // Small delay for the writer task to drain
    tokio::time::sleep(Duration::from_millis(100)).await;

    // Query all observations via API
    let resp: Value = reqwest::get(format!("{base}/api/observe?limit=10"))
        .await
        .unwrap()
        .json()
        .await
        .unwrap();

    let obs = resp["observations"].as_array().unwrap();
    assert_eq!(obs.len(), 2, "expected 2 observations, got {}", obs.len());

    // Query errors only
    let resp: Value = reqwest::get(format!("{base}/api/observe?severity_min=error"))
        .await
        .unwrap()
        .json()
        .await
        .unwrap();

    let obs = resp["observations"].as_array().unwrap();
    assert_eq!(obs.len(), 1, "expected 1 error observation");
    assert_eq!(obs[0]["severity"], "error");

    // Query by kind
    let resp: Value = reqwest::get(format!("{base}/api/observe?kinds=query"))
        .await
        .unwrap()
        .json()
        .await
        .unwrap();

    let obs = resp["observations"].as_array().unwrap();
    assert_eq!(obs.len(), 1, "expected 1 query observation");
}

// -----------------------------------------------------------------------
// Batch ingest → query
// -----------------------------------------------------------------------

#[tokio::test]
async fn batch_ingest_to_query() {
    let store: Arc<dyn StateModel> = Arc::new(MemoryStore::new());
    let (base, _tx, _handle) = start_server(store).await;

    let resp = reqwest::Client::new()
        .post(format!("{base}/ingest/batch"))
        .json(&json!([
            {"kind": "log", "data": {"msg": "one"}, "severity": "info"},
            {"kind": "log", "data": {"msg": "two"}, "severity": "info"},
            {"kind": "exception", "data": {"message": "boom"}, "severity": "error"},
        ]))
        .send()
        .await
        .unwrap();
    assert_eq!(resp.status(), 202);

    let body: Value = resp.json().await.unwrap();
    assert_eq!(body["count"], 3);

    tokio::time::sleep(Duration::from_millis(100)).await;

    // All 3 should be queryable
    let resp: Value = reqwest::get(format!("{base}/api/observe?limit=10"))
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(resp["observations"].as_array().unwrap().len(), 3);

    // Filter to errors only
    let resp: Value = reqwest::get(format!("{base}/api/observe?severity_min=error"))
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(resp["observations"].as_array().unwrap().len(), 1);
}

// -----------------------------------------------------------------------
// Summary endpoint reflects ingested data
// -----------------------------------------------------------------------

#[tokio::test]
async fn summary_reflects_state() {
    let store: Arc<dyn StateModel> = Arc::new(MemoryStore::new());
    let (base, _tx, _handle) = start_server(store).await;

    // Empty state
    let resp: Value = reqwest::get(format!("{base}/api/summary"))
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(resp["observation_count"], 0);
    assert_eq!(resp["health"], "no_sources");

    // Ingest some data
    reqwest::Client::new()
        .post(format!("{base}/ingest"))
        .json(&json!({"kind": "exception", "data": {"message": "err"}, "severity": "error"}))
        .send()
        .await
        .unwrap();

    tokio::time::sleep(Duration::from_millis(100)).await;

    let resp: Value = reqwest::get(format!("{base}/api/summary"))
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(resp["observation_count"], 1);
    assert!(resp["error_count_last_60s"].as_u64().unwrap() >= 1);
}

// -----------------------------------------------------------------------
// Checkpoint-based pagination
// -----------------------------------------------------------------------

#[tokio::test]
async fn checkpoint_pagination() {
    let store: Arc<dyn StateModel> = Arc::new(MemoryStore::new());
    let (base, _tx, _handle) = start_server(store).await;

    // Ingest first batch
    reqwest::Client::new()
        .post(format!("{base}/ingest/batch"))
        .json(&json!([
            {"kind": "log", "data": {"msg": "old-1"}},
            {"kind": "log", "data": {"msg": "old-2"}},
        ]))
        .send()
        .await
        .unwrap();

    tokio::time::sleep(Duration::from_millis(100)).await;

    // Get checkpoint
    let resp: Value = reqwest::get(format!("{base}/api/observe?limit=10"))
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let checkpoint = resp["checkpoint"].as_u64().unwrap();
    assert_eq!(resp["observations"].as_array().unwrap().len(), 2);

    // Ingest second batch
    reqwest::Client::new()
        .post(format!("{base}/ingest/batch"))
        .json(&json!([
            {"kind": "log", "data": {"msg": "new-1"}},
        ]))
        .send()
        .await
        .unwrap();

    tokio::time::sleep(Duration::from_millis(100)).await;

    // Query since checkpoint -- should only get the new one
    let resp: Value = reqwest::get(format!("{base}/api/observe?since={checkpoint}&limit=10"))
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let obs = resp["observations"].as_array().unwrap();
    assert_eq!(obs.len(), 1, "expected 1 new observation after checkpoint");
}

// -----------------------------------------------------------------------
// SSE streaming receives observations in real-time
// -----------------------------------------------------------------------

#[tokio::test]
async fn sse_stream_receives_observations() {
    let store: Arc<dyn StateModel> = Arc::new(MemoryStore::new());
    let (base, _tx, _handle) = start_server(store).await;

    // Connect SSE client
    let (result_tx, mut result_rx) = tokio::sync::mpsc::channel::<String>(10);

    let sse_base = base.clone();
    let sse_task = tokio::spawn(async move {
        use reqwest_eventsource::{Event, EventSource};
        use tokio_stream::StreamExt;

        let mut es = EventSource::get(format!("{sse_base}/api/stream"));
        while let Some(event) = es.next().await {
            match event {
                Ok(Event::Message(msg)) => {
                    let _ = result_tx.send(msg.data).await;
                }
                Ok(Event::Open) => {}
                Err(_) => break,
            }
        }
    });

    // Give SSE time to connect
    tokio::time::sleep(Duration::from_millis(200)).await;

    // Ingest while SSE is listening
    reqwest::Client::new()
        .post(format!("{base}/ingest"))
        .json(&json!({"kind": "log", "data": {"msg": "streamed"}, "severity": "info"}))
        .send()
        .await
        .unwrap();

    // Should receive via SSE within a reasonable time
    let received = tokio::time::timeout(Duration::from_secs(3), result_rx.recv())
        .await
        .expect("SSE timed out")
        .expect("SSE channel closed");

    let obs: Value = serde_json::from_str(&received).unwrap();
    assert_eq!(obs["severity"], "info");

    sse_task.abort();
}

// -----------------------------------------------------------------------
// Normalization: various JSON shapes produce correct observations
// -----------------------------------------------------------------------

#[tokio::test]
async fn normalization_edge_cases() {
    let store: Arc<dyn StateModel> = Arc::new(MemoryStore::new());
    let (base, _tx, _handle) = start_server(store).await;
    let client = reqwest::Client::new();

    // Bare JSON with no meta fields → kind=log, severity=debug
    client
        .post(format!("{base}/ingest"))
        .json(&json!({"message": "bare"}))
        .send()
        .await
        .unwrap();

    // Channel without kind → custom
    client
        .post(format!("{base}/ingest"))
        .json(&json!({"channel": "events", "data": {"x": 1}}))
        .send()
        .await
        .unwrap();

    // Query missing duration_ms → falls back to custom
    client
        .post(format!("{base}/ingest"))
        .json(&json!({"kind": "query", "data": {"sql": "SELECT 1"}}))
        .send()
        .await
        .unwrap();

    // Full query with all fields
    client
        .post(format!("{base}/ingest"))
        .json(&json!({"kind": "query", "data": {"sql": "SELECT 1", "duration_ms": 2.5}}))
        .send()
        .await
        .unwrap();

    tokio::time::sleep(Duration::from_millis(100)).await;

    let resp: Value = reqwest::get(format!("{base}/api/observe?limit=10"))
        .await
        .unwrap()
        .json()
        .await
        .unwrap();

    let obs = resp["observations"].as_array().unwrap();
    assert_eq!(obs.len(), 4);

    // Verify kinds
    assert_eq!(obs[0]["kind"]["type"], "log");
    assert_eq!(obs[1]["kind"]["type"], "custom");
    assert_eq!(obs[1]["kind"]["channel"], "events");
    assert_eq!(obs[2]["kind"]["type"], "custom"); // query fallback
    assert_eq!(obs[3]["kind"]["type"], "query"); // proper query
}

// -----------------------------------------------------------------------
// SQLite store: same pipeline with real persistence
// -----------------------------------------------------------------------

#[tokio::test]
async fn sqlite_store_pipeline() {
    let tmp = tempfile::NamedTempFile::new().unwrap();
    let store: Arc<dyn StateModel> = Arc::new(SqliteStore::open(tmp.path()).unwrap());
    let (base, _tx, _handle) = start_server(store).await;

    // Ingest
    reqwest::Client::new()
        .post(format!("{base}/ingest"))
        .json(
            &json!({"kind": "metric", "data": {"name": "cpu", "value": 42.5}, "severity": "info"}),
        )
        .send()
        .await
        .unwrap();

    tokio::time::sleep(Duration::from_millis(100)).await;

    // Query
    let resp: Value = reqwest::get(format!("{base}/api/observe?kinds=metric"))
        .await
        .unwrap()
        .json()
        .await
        .unwrap();

    let obs = resp["observations"].as_array().unwrap();
    assert_eq!(obs.len(), 1);
    assert_eq!(obs[0]["kind"]["type"], "metric");
}

// -----------------------------------------------------------------------
// Health endpoint always works
// -----------------------------------------------------------------------

#[tokio::test]
async fn health_endpoint() {
    let store: Arc<dyn StateModel> = Arc::new(MemoryStore::new());
    let (base, _tx, _handle) = start_server(store).await;

    let resp = reqwest::get(format!("{base}/health")).await.unwrap();
    assert_eq!(resp.status(), 200);
    assert_eq!(resp.text().await.unwrap(), "ok");
}

// -----------------------------------------------------------------------
// Text search across observations
// -----------------------------------------------------------------------

#[tokio::test]
async fn text_search_filter() {
    let store: Arc<dyn StateModel> = Arc::new(MemoryStore::new());
    let (base, _tx, _handle) = start_server(store).await;
    let client = reqwest::Client::new();

    client
        .post(format!("{base}/ingest"))
        .json(&json!({"kind": "log", "data": {"msg": "connection refused"}}))
        .send()
        .await
        .unwrap();

    client
        .post(format!("{base}/ingest"))
        .json(&json!({"kind": "log", "data": {"msg": "request completed"}}))
        .send()
        .await
        .unwrap();

    tokio::time::sleep(Duration::from_millis(100)).await;

    let resp: Value = reqwest::get(format!("{base}/api/observe?text_match=refused"))
        .await
        .unwrap()
        .json()
        .await
        .unwrap();

    let obs = resp["observations"].as_array().unwrap();
    assert_eq!(obs.len(), 1);
}

// -----------------------------------------------------------------------
// License state → MCP tool gating (via rmcp duplex transport)
// -----------------------------------------------------------------------

fn create_mcp(
    store: Arc<dyn StateModel>,
    license_rx: tokio::sync::watch::Receiver<LicenseInfo>,
) -> daemon8_mcp::DaemonMcp {
    let (obs_tx, _) = mpsc::unbounded_channel();
    let (chrome_tx, _) = mpsc::unbounded_channel();
    let (_, chrome_state_rx) =
        tokio::sync::watch::channel(daemon8_chrome::ConnectionState::Disconnected);
    let (sub_tx, _) = tokio::sync::watch::channel(None);
    let sub_tx = std::sync::Arc::new(sub_tx);
    let capability = Arc::new(Capability {
        tier: CapabilityTier::Pro,
        reasons: vec![],
    });
    daemon8_mcp::DaemonMcp::new(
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

/// v2 session continuity invariant: runtime license state changes do NOT gate
/// tool calls. Tools registered at startup (based on CapabilityGate tier at boot)
/// continue to function for the full lifetime of a running session. License revocation
/// is handled at the NEXT boot via CapabilityGate::evaluate() — not mid-session.
#[tokio::test]
async fn mcp_tools_not_gated_by_runtime_license_state() {
    use rmcp::ServiceExt;
    use rmcp::model::CallToolRequestParams;

    let store: Arc<dyn StateModel> = Arc::new(MemoryStore::new());
    let (license_tx, license_rx) = tokio::sync::watch::channel(LicenseInfo::valid());
    let server = create_mcp(store, license_rx);

    let (server_io, client_io) = tokio::io::duplex(4096);

    let server_handle = tokio::spawn(async move {
        let svc = server.serve(server_io).await.expect("server start failed");
        svc.waiting().await.expect("server failed");
    });

    #[derive(Debug, Clone, Default)]
    struct TestClient;
    impl rmcp::handler::client::ClientHandler for TestClient {
        fn get_info(&self) -> rmcp::model::ClientInfo {
            rmcp::model::ClientInfo::default()
        }
    }

    let client = TestClient
        .serve(client_io)
        .await
        .expect("client start failed");

    // With valid license, debug_summary should return observation data (not an error)
    let result = client
        .call_tool(CallToolRequestParams::new("debug_summary"))
        .await
        .expect("tool call failed");

    let text = result
        .content
        .first()
        .and_then(|c| c.raw.as_text())
        .map(|t| t.text.as_str())
        .unwrap_or("");
    assert!(
        !text.contains("\"error\""),
        "expected valid response, got: {text}"
    );
    assert!(
        text.contains("observation_count"),
        "expected summary JSON, got: {text}"
    );

    // Simulate license revocation mid-session via the watch channel.
    // v2: this must NOT interrupt active tool calls — the session continues.
    license_tx.send_replace(LicenseInfo::expired("subscription expired".into()));

    // debug_summary must still return valid summary data (runtime state not consulted).
    let result = client
        .call_tool(CallToolRequestParams::new("debug_summary"))
        .await
        .expect("tool call failed");

    let text = result
        .content
        .first()
        .and_then(|c| c.raw.as_text())
        .map(|t| t.text.as_str())
        .unwrap_or("");
    assert!(
        text.contains("observation_count"),
        "v2: debug_summary must return valid data after license state change, got: {text}"
    );
    assert!(
        !text.contains("subscription expired"),
        "v2: debug_summary must NOT return a license error at runtime, got: {text}"
    );

    // debug_observe must also continue functioning — tool registration is not revoked mid-session.
    let result = client
        .call_tool(
            CallToolRequestParams::new("debug_observe")
                .with_arguments(serde_json::json!({"limit": 5}).as_object().unwrap().clone()),
        )
        .await
        .expect("tool call failed");

    let text = result
        .content
        .first()
        .and_then(|c| c.raw.as_text())
        .map(|t| t.text.as_str())
        .unwrap_or("");
    assert!(
        !text.contains("subscription expired"),
        "v2: debug_observe must NOT return a license error after runtime state change, got: {text}"
    );

    client.cancel().await.ok();
    server_handle.abort();
}

// mcp_get_info_shows_trial_days removed: the stale trial-days push_str in
// get_info() was deleted as part of Q1A-6 (Batch 4).  License status
// notifications are now injected per-tool-call via LicenseStatusNotifier
// (defined in crates/types) rather than baked into server instructions.

#[tokio::test]
async fn mcp_get_info_hides_trial_for_paid() {
    use rmcp::ServerHandler;

    let store: Arc<dyn StateModel> = Arc::new(MemoryStore::new());

    let (_tx, rx) = tokio::sync::watch::channel(LicenseInfo {
        valid: true,
        days_remaining: Some(365),
        message: None,
        status: daemon8_types::LicenseStatus::Active,
    });
    let mcp = create_mcp(store, rx);

    let info = mcp.get_info();
    let instructions = info.instructions.unwrap_or_default();
    assert!(
        !instructions.contains("Trial:"),
        "expected no trial notice for paid license, got: {instructions}"
    );
}
