use std::future::Future;
use std::pin::Pin;
use std::sync::{Arc, Mutex};

use daemon8_store::StateModel;
use daemon8_types::{
    Checkpoint, DevicePlatform, Filter, LicenseInfo, Observation, ObservationKindTag,
    OriginPattern, Severity,
};
use rmcp::handler::server::router::tool::ToolRouter;
use rmcp::handler::server::wrapper::Parameters;
use rmcp::model::{Implementation, ServerCapabilities, ServerInfo};
use rmcp::schemars::{self, JsonSchema};
use rmcp::{ServerHandler, tool, tool_handler, tool_router};
use serde::Deserialize;
use tracing::warn;

/// Result of a device screenshot capture.
pub struct DeviceScreenshotResult {
    pub png_bytes: Vec<u8>,
    pub source: String,
}

/// Callback type for device screenshot capture. Receives (serial, platform) and
/// returns PNG bytes + source label. Constructed by the daemon crate with access
/// to ADB transport and xcap.
pub type DeviceScreenshotFn = Arc<
    dyn Fn(
            String,
            DevicePlatform,
        ) -> Pin<Box<dyn Future<Output = anyhow::Result<DeviceScreenshotResult>> + Send>>
        + Send
        + Sync,
>;

#[derive(Debug)]
pub enum ChromeCommand {
    Connect { endpoint: String },
    Action(daemon8_chrome::BrowserAction),
}

#[derive(Debug, Deserialize, JsonSchema)]
pub struct ObserveParams {
    #[schemars(
        description = "Filter by observation kind: log, query, http_exchange, exception, js_exception, lifecycle, state_snapshot, metric, custom. Browser console output is 'log', browser JS errors are 'js_exception', page load events are 'lifecycle', network requests are 'http_exchange'."
    )]
    pub kinds: Option<Vec<String>>,

    #[schemars(description = "Minimum severity threshold: trace, debug, info, warn, error")]
    pub severity_min: Option<String>,

    #[schemars(
        description = "Filter by origin pattern: 'app' or 'app:name' for applications, 'browser' or 'browser:tab_id' for browser tabs, 'device' or 'device:serial' for devices. Omit to see all origins."
    )]
    pub origins: Option<Vec<String>>,

    #[schemars(description = "Substring search across observation data")]
    pub text_match: Option<String>,

    #[schemars(description = "Return only observations after this checkpoint id")]
    pub since_checkpoint: Option<u64>,

    #[schemars(description = "Maximum number of results to return (default 50)")]
    pub limit: Option<usize>,
}

#[derive(Debug, Deserialize, JsonSchema)]
pub struct ConnectParams {
    #[schemars(description = "Browser DevTools endpoint URL (default http://localhost:9222)")]
    pub endpoint: String,
}

#[derive(Debug, Deserialize, JsonSchema, PartialEq)]
#[serde(rename_all = "snake_case")]
pub enum DebugAction {
    EvalJs,
    Screenshot,
    InjectCss,
    RevertCss,
    ListTabs,
    GetPerfMetrics,
    GetDom,
    SetViewport,
    ClearViewport,
    NetworkConditions,
    Navigate,
    StorageClear,
    StorageInspect,
    StorageSet,
    ElementAtPoint,
}

#[derive(Debug, Deserialize, JsonSchema)]
#[serde(rename_all = "snake_case")]
pub enum NetworkPreset {
    Offline,
    #[serde(rename = "slow-3g")]
    Slow3g,
    #[serde(rename = "fast-3g")]
    Fast3g,
    Restore,
}

impl NetworkPreset {
    fn as_str(&self) -> &'static str {
        match self {
            Self::Offline => "offline",
            Self::Slow3g => "slow-3g",
            Self::Fast3g => "fast-3g",
            Self::Restore => "restore",
        }
    }
}

#[derive(Debug, Deserialize, JsonSchema)]
#[serde(rename_all = "snake_case")]
pub enum StoreType {
    Localstorage,
    Sessionstorage,
    Cookie,
}

impl StoreType {
    fn as_str(&self) -> &'static str {
        match self {
            Self::Localstorage => "localstorage",
            Self::Sessionstorage => "sessionstorage",
            Self::Cookie => "cookie",
        }
    }
}

#[derive(Debug, Deserialize, JsonSchema)]
pub struct ActParams {
    pub action: DebugAction,
    #[schemars(description = "Target tab ID (omit for first/default tab)")]
    pub tab_id: Option<String>,
    #[schemars(description = "JavaScript expression to evaluate (for eval_js)")]
    pub expression: Option<String>,
    #[schemars(description = "CSS selector for element screenshot (for screenshot)")]
    pub selector: Option<String>,
    #[schemars(description = "CSS text to inject (for inject_css)")]
    pub css: Option<String>,
    #[schemars(description = "Track injected CSS for later revert (for inject_css, default true)")]
    pub temporary: Option<bool>,
    #[schemars(
        description = "Device serial for device screenshot (e.g. 'emulator-5554'). When provided with action='screenshot', captures from the device instead of the browser. Uses host window capture for emulators, ADB for physical devices."
    )]
    pub device_serial: Option<String>,
    #[schemars(
        description = "Device platform hint: 'android' or 'vega'. Used with device_serial to select the right capture method. Defaults to 'android'."
    )]
    pub device_platform: Option<String>,
    #[schemars(description = "Viewport width in CSS pixels (for set_viewport). iPhone 15=390, Pixel 8=412, iPad=820, desktop=1280")]
    pub viewport_width: Option<u32>,
    #[schemars(description = "Viewport height in CSS pixels (for set_viewport). iPhone 15=844, Pixel 8=915, iPad=1180, desktop=800")]
    pub viewport_height: Option<u32>,
    #[schemars(description = "Device pixel ratio / scale factor (for set_viewport). iPhone 15=3.0, Pixel 8=2.625, iPad=2.0, desktop=1.0")]
    pub viewport_scale: Option<f64>,
    #[schemars(description = "Enable mobile emulation with touch events (for set_viewport). true for mobile devices, false for desktop")]
    pub viewport_mobile: Option<bool>,
    #[schemars(description = "User-agent string override (for set_viewport, optional)")]
    pub viewport_ua: Option<String>,
    #[schemars(description = "Network preset for network_conditions. offline=no connectivity, slow-3g=400ms/780Kbps, fast-3g=150ms/1.6Mbps, restore=remove throttling")]
    pub network_preset: Option<NetworkPreset>,
    #[schemars(description = "Storage type for storage_set")]
    pub store_type: Option<StoreType>,
    #[schemars(description = "Storage key to read or write (for storage_set)")]
    pub storage_key: Option<String>,
    #[schemars(description = "Storage value to write (for storage_set)")]
    pub storage_value: Option<String>,
    #[schemars(description = "Comma-separated storage types to clear (for storage_clear): 'cookies', 'local_storage', 'session_storage', 'indexeddb', 'cache_storage', 'service_workers', 'all'. Default: 'all'")]
    pub storage_types: Option<String>,
    #[schemars(description = "X coordinate in CSS pixels (for element_at_point)")]
    pub x: Option<f64>,
    #[schemars(description = "Y coordinate in CSS pixels (for element_at_point)")]
    pub y: Option<f64>,
    #[schemars(description = "URL to navigate to (for navigate)")]
    pub url: Option<String>,
}

#[derive(Debug, Deserialize, JsonSchema)]
pub struct IngestParams {
    #[schemars(
        description = "Your agent or application name (e.g. 'my-agent'). Used for filtering with origins=['app:name']."
    )]
    pub app: Option<String>,

    #[schemars(
        description = "Observation kind: log, metric, query, exception, custom. Defaults to log."
    )]
    pub kind: Option<String>,

    #[schemars(
        description = "Severity: trace, debug, info, warn, error. Defaults to info. Setting warn or error triggers a real-time alert push to all connected agent sessions."
    )]
    pub severity: Option<String>,

    #[schemars(
        description = "The observation payload (JSON object). Use a 'message' key for clean alert formatting: {\"message\": \"what happened\"}. Additional fields are preserved."
    )]
    pub data: serde_json::Value,

    #[schemars(description = "Channel name for custom kind observations.")]
    pub channel: Option<String>,
}

#[derive(Debug, Deserialize, JsonSchema)]
pub struct SubscribeParams {
    #[schemars(
        description = "Filter by observation kind: log, query, http_exchange, exception, js_exception, lifecycle, metric, custom. Omit for all kinds."
    )]
    pub kinds: Option<Vec<String>>,

    #[schemars(
        description = "Minimum severity threshold: trace, debug, info, warn, error. Default: warn (only warn and error push alerts)."
    )]
    pub severity_min: Option<String>,

    #[schemars(
        description = "Filter by origin: 'app' or 'app:name' for applications, 'browser' for browser tabs. Omit for all origins."
    )]
    pub origins: Option<Vec<String>>,

    #[schemars(description = "Substring match in observation data. Omit for no text filtering.")]
    pub text_match: Option<String>,
}

fn parse_origin_pattern(s: &str) -> OriginPattern {
    match s.split_once(':') {
        Some(("app", "*")) | None if s == "app" => OriginPattern::AnyApplication,
        Some(("app", name)) => OriginPattern::ApplicationNamed(name.to_string()),
        Some(("browser", "*")) | None if s == "browser" => OriginPattern::AnyBrowser,
        Some(("browser", tab_id)) => OriginPattern::BrowserTab(tab_id.to_string()),
        Some(("device", "*")) | None if s == "device" => OriginPattern::AnyDevice,
        Some(("device", serial)) => OriginPattern::DeviceSerial(serial.to_string()),
        // Fall through: treat bare string as application name
        _ => OriginPattern::ApplicationNamed(s.to_string()),
    }
}

pub struct DaemonMcp {
    store: Arc<dyn StateModel>,
    obs_tx: tokio::sync::mpsc::UnboundedSender<Observation>,
    chrome_tx: tokio::sync::mpsc::UnboundedSender<ChromeCommand>,
    chrome_state: tokio::sync::watch::Receiver<daemon8_chrome::ConnectionState>,
    chrome_endpoint: Mutex<Option<String>>,
    last_checkpoint: Mutex<Checkpoint>,
    device_screenshot_fn: Option<DeviceScreenshotFn>,
    license_state: tokio::sync::watch::Receiver<LicenseInfo>,
    subscription_tx: Arc<tokio::sync::watch::Sender<Option<Filter>>>,
    tool_router: ToolRouter<Self>,
}

#[tool_router]
impl DaemonMcp {
    #[allow(clippy::too_many_arguments)]
    pub fn new(
        store: Arc<dyn StateModel>,
        obs_tx: tokio::sync::mpsc::UnboundedSender<Observation>,
        chrome_tx: tokio::sync::mpsc::UnboundedSender<ChromeCommand>,
        chrome_state: tokio::sync::watch::Receiver<daemon8_chrome::ConnectionState>,
        chrome_endpoint: Option<String>,
        device_screenshot_fn: Option<DeviceScreenshotFn>,
        license_state: tokio::sync::watch::Receiver<LicenseInfo>,
        subscription_tx: Arc<tokio::sync::watch::Sender<Option<Filter>>>,
    ) -> Self {
        Self {
            store,
            obs_tx,
            chrome_tx,
            chrome_state,
            chrome_endpoint: Mutex::new(chrome_endpoint),
            last_checkpoint: Mutex::new(Checkpoint(0)),
            device_screenshot_fn,
            license_state,
            subscription_tx,
            tool_router: Self::tool_router(),
        }
    }

    pub fn subscription_rx(&self) -> tokio::sync::watch::Receiver<Option<Filter>> {
        self.subscription_tx.subscribe()
    }

    fn check_license(&self) -> Option<String> {
        let info = self.license_state.borrow();
        if !info.valid {
            let msg = info.message.as_deref().unwrap_or("License expired");
            Some(error_json(&format!("{msg}. Renew at https://daemon8.ai")))
        } else {
            None
        }
    }

    /// Ensure Chrome is connected, waiting up to `timeout` for the connection.
    /// Returns Ok if connected, Err with a user-facing error message if not.
    async fn ensure_chrome_connected(&self, timeout: std::time::Duration) -> Result<(), String> {
        use daemon8_chrome::ConnectionState;

        let state = *self.chrome_state.borrow();
        match state {
            ConnectionState::Connected => Ok(()),
            ConnectionState::Disconnected => {
                let endpoint = self
                    .chrome_endpoint
                    .lock()
                    .ok()
                    .and_then(|e| e.clone())
                    .unwrap_or_else(|| "http://localhost:9222".to_string());
                let _ = self.chrome_tx.send(ChromeCommand::Connect { endpoint });
                let result = self.wait_for_connected(timeout).await;
                if result.is_ok() {
                    tokio::time::sleep(std::time::Duration::from_secs(2)).await;
                }
                result
            }
            ConnectionState::Connecting | ConnectionState::Reconnecting => {
                self.wait_for_connected(timeout).await
            }
        }
    }

    async fn wait_for_connected(&self, timeout: std::time::Duration) -> Result<(), String> {
        use daemon8_chrome::ConnectionState;

        let mut rx = self.chrome_state.clone();
        let result = tokio::time::timeout(timeout, async {
            loop {
                if *rx.borrow_and_update() == ConnectionState::Connected {
                    return true;
                }
                if rx.changed().await.is_err() {
                    return false;
                }
            }
        })
        .await;
        match result {
            Ok(true) => Ok(()),
            _ => Err(
                "Browser connection timed out. The daemon will keep retrying in the background."
                    .into(),
            ),
        }
    }

    #[tool(
        name = "debug_observe",
        description = "Query runtime observations from connected applications and browsers. Returns logs, HTTP exchanges, JS exceptions, console output, network activity, SQL queries, and application telemetry. IMPORTANT: Observations are real-time -- ALWAYS re-call to get fresh data. Never rely on previous results.\n\nFilters: kinds (log, query, http_exchange, exception, js_exception, lifecycle, state_snapshot, metric, custom), severity_min (trace/debug/info/warn/error), origins (app:name, browser, device), text_match (substring search in data). Use since_checkpoint for incremental polling.\n\nCommon patterns:\n- After a user reports a bug: check origins=['browser'] for console errors and failed network requests\n- After running code: check origins=['app'] for application logs, SQL queries, and exceptions\n- Monitor a specific service: origins=['app:user-api'] with since_checkpoint for incremental updates\n- Find a specific error: text_match='ConnectionRefused' or severity_min='error'\n- Read messages from another agent: origins=['app:agent-name'] with since_checkpoint"
    )]
    async fn debug_observe(&self, Parameters(params): Parameters<ObserveParams>) -> String {
        if let Some(err) = self.check_license() {
            return err;
        }
        // If the caller wants browser observations, ensure Chrome is connected.
        let wants_browser = params
            .origins
            .as_ref()
            .is_some_and(|origins| origins.iter().any(|o| o.starts_with("browser")));
        if wants_browser
            && let Err(e) = self
                .ensure_chrome_connected(std::time::Duration::from_secs(10))
                .await
        {
            // Don't fail -- still query the store for whatever's there,
            // but include the connection error in the response.
            tracing::warn!("Browser not available for observation: {e}");
        }

        let kinds = params.kinds.map(|v| {
            v.iter()
                .filter_map(|s| match s.parse::<ObservationKindTag>() {
                    Ok(k) => Some(k),
                    Err(e) => {
                        warn!("ignoring unknown kind '{}': {}", s, e);
                        None
                    }
                })
                .collect()
        });

        let severity_min = params
            .severity_min
            .and_then(|s| match s.parse::<Severity>() {
                Ok(sev) => Some(sev),
                Err(e) => {
                    warn!("ignoring unknown severity '{}': {}", s, e);
                    None
                }
            });

        let origins = params
            .origins
            .map(|v| v.iter().map(|s| parse_origin_pattern(s)).collect());

        let since = params.since_checkpoint.map(Checkpoint);

        let filter = Filter {
            kinds,
            severity_min,
            origins,
            text_match: params.text_match,
            since,
            limit: Some(params.limit.unwrap_or(50).min(500)),
        };

        match self.store.query(&filter) {
            Ok(slice) => {
                if wants_browser {
                    // Include chrome connection state so the LLM knows
                    // whether Chrome is connected even when observations are empty.
                    let chrome_state = *self.chrome_state.borrow();
                    let mut result = serde_json::to_value(&slice).unwrap_or_default();
                    result["browser_state"] = serde_json::json!(format!("{chrome_state}"));
                    serde_json::to_string_pretty(&result)
                        .unwrap_or_else(|e| error_json(&format!("serialization failed: {e}")))
                } else {
                    serde_json::to_string_pretty(&slice)
                        .unwrap_or_else(|e| error_json(&format!("serialization failed: {e}")))
                }
            }
            Err(e) => error_json(&format!("query failed: {e}")),
        }
    }

    #[tool(
        name = "debug_summary",
        description = "Get a high-level health snapshot: total observation count, errors in last 60s, active channels, connected data sources, and health status. Call this FIRST when starting a debugging session to understand what data is flowing. Also useful to check if a specific application is sending telemetry (its name will appear in connections) or if the browser is connected."
    )]
    async fn debug_summary(&self) -> String {
        if let Some(err) = self.check_license() {
            return err;
        }
        match self.store.summary() {
            Ok(summary) => serde_json::to_string_pretty(&summary)
                .unwrap_or_else(|e| error_json(&format!("serialization failed: {e}"))),
            Err(e) => error_json(&format!("summary failed: {e}")),
        }
    }

    #[tool(
        name = "debug_checkpoint",
        description = "Mark the current position in the observation stream. Returns a checkpoint id for use with debug_observe's since_checkpoint parameter. Use this before making a change (running code, deploying, etc.) so you can query only observations that occurred after that point. Pattern: checkpoint -> make change -> observe with since_checkpoint to see exactly what happened."
    )]
    async fn debug_checkpoint(&self) -> String {
        let current = self.store.checkpoint();
        match self.last_checkpoint.lock() {
            Ok(mut last) => {
                *last = current;
            }
            Err(e) => {
                warn!("checkpoint lock poisoned: {}", e);
            }
        }
        serde_json::to_string_pretty(&serde_json::json!({ "checkpoint": current.0 }))
            .unwrap_or_else(|e| error_json(&format!("serialization failed: {e}")))
    }

    #[tool(
        name = "debug_connections",
        description = "List all active data source connections feeding observations into the daemon. Shows browser connection state and any connected applications. State is one of: connected, connecting, reconnecting, disconnected."
    )]
    async fn debug_connections(&self) -> String {
        let chrome_state = *self.chrome_state.borrow();
        let chrome_endpoint = self.chrome_endpoint.lock().ok().and_then(|e| e.clone());

        let mut result = serde_json::json!({
            "browser": {
                "state": format!("{chrome_state}"),
                "endpoint": chrome_endpoint,
            }
        });

        if let Ok(summary) = self.store.summary()
            && !summary.connections.is_empty()
        {
            result["applications"] = serde_json::to_value(&summary.connections).unwrap_or_default();
        }

        serde_json::to_string_pretty(&result)
            .unwrap_or_else(|e| error_json(&format!("serialization failed: {e}")))
    }

    #[tool(
        name = "debug_connect",
        description = "Override the browser DevTools endpoint. Default is http://localhost:9222. The daemon auto-discovers the browser and reconnects on its own -- only use this if the browser is on a non-standard port. Do NOT call this for troubleshooting; the daemon handles reconnection automatically."
    )]
    async fn debug_connect(&self, Parameters(params): Parameters<ConnectParams>) -> String {
        let endpoint = params.endpoint.clone();
        if let Ok(mut stored) = self.chrome_endpoint.lock() {
            *stored = Some(endpoint.clone());
        }
        match self.chrome_tx.send(ChromeCommand::Connect {
            endpoint: params.endpoint,
        }) {
            Ok(()) => serde_json::to_string(&serde_json::json!({
                "status": "connecting",
                "endpoint": endpoint,
            }))
            .unwrap_or_default(),
            Err(_) => error_json("Daemon is shutting down."),
        }
    }

    #[tool(
        name = "debug_act",
        description = "Perform browser or device actions.\n\n- eval_js: Run JavaScript in a browser tab. Use to read DOM state, check variables, trigger actions, or validate fixes. Returns {result: string}. Example: expression='document.querySelector(\".error\")?.textContent'\n- screenshot: Capture a PNG. Returns {screenshot: path, size_bytes: N}. Use after making visual changes to verify. Optional 'selector' for element-level capture.\n- inject_css: Add styles to a page. Use to prototype visual fixes or highlight elements. Returns {injected: true, element_id: string}.\n- revert_css: Remove all injected CSS. Returns {reverted_count: N}.\n- list_tabs: Show all monitored tabs. Returns {tabs: [{id, url, title}]}. Use to find the right tab_id for targeted actions.\n- get_perf_metrics: Read performance counters. Use to diagnose slow pages.\n- get_dom: Get HTML of page or element. Use to inspect rendered markup when eval_js is overkill.\n- set_viewport: Mobile emulation. Presets: iPhone 15 (viewport_width=390 viewport_height=844 viewport_scale=3.0 viewport_mobile=true), Pixel 8 (412x915 scale=2.625), iPad (820x1180 scale=2.0), desktop (1280x800 scale=1.0 mobile=false).\n- clear_viewport: Restore desktop viewport.\n- network_conditions: Simulate network. network_preset: 'offline', 'slow-3g', 'fast-3g', 'restore'. Always restore after testing.\n- navigate: Go to URL, waits for full load. Requires 'url'. Use instead of eval_js window.location.\n- storage_clear: Clear storage for current origin. storage_types: 'all' or comma-separated: 'cookies,local_storage,session_storage,indexeddb,cache_storage,service_workers'.\n- storage_inspect: Read all localStorage, sessionStorage, and cookies. No extra params.\n- storage_set: Write storage. store_type: 'localstorage'/'sessionstorage'/'cookie'. Requires storage_key + storage_value.\n- element_at_point: What's on top at (x,y)? Requires x and y. Use when clicks aren't landing.\n\nUse tab_id to target a specific tab (get IDs from list_tabs). Omit for the default tab."
    )]
    async fn debug_act(&self, Parameters(params): Parameters<ActParams>) -> String {
        if let Some(err) = self.check_license() {
            return err;
        }
        use daemon8_chrome::BrowserAction;

        // Device screenshot: bypass Chrome entirely
        if params.action == DebugAction::Screenshot && params.device_serial.is_some() {
            return self.handle_device_screenshot(&params).await;
        }

        if let Err(e) = self
            .ensure_chrome_connected(std::time::Duration::from_secs(10))
            .await
        {
            return error_json(&e);
        }

        let (reply_tx, reply_rx) =
            tokio::sync::oneshot::channel::<Result<serde_json::Value, anyhow::Error>>();

        // Build the BrowserAction and a mapper that converts the typed reply
        // into a uniform serde_json::Value result for the wrapper oneshot.
        let action: BrowserAction = match params.action {
            DebugAction::EvalJs => {
                let expression = match params.expression {
                    Some(expr) => expr,
                    None => return error_json("eval_js requires 'expression' parameter"),
                };
                let (tx, rx) = tokio::sync::oneshot::channel();
                let reply_tx = reply_tx;
                tokio::spawn(async move {
                    let result = rx
                        .await
                        .map_err(|_| anyhow::anyhow!("browser task died"))
                        .and_then(|r| r)
                        .map(|s| serde_json::json!({ "result": s }));
                    let _ = reply_tx.send(result);
                });
                BrowserAction::EvalJs {
                    tab_id: params.tab_id,
                    expression,
                    reply: tx,
                }
            }
            DebugAction::Screenshot => {
                let (tx, rx) = tokio::sync::oneshot::channel();
                let reply_tx = reply_tx;
                let selector = params.selector.clone();
                tokio::spawn(async move {
                    let result = rx
                        .await
                        .map_err(|_| anyhow::anyhow!("browser task died"))
                        .and_then(|r| r)
                        .and_then(|bytes: Vec<u8>| {
                            let path = screenshot_path("browser", selector.as_deref());
                            std::fs::write(&path, &bytes)
                                .map_err(|e| anyhow::anyhow!("failed to write screenshot: {e}"))?;
                            Ok(serde_json::json!({
                                "screenshot": path.display().to_string(),
                                "size_bytes": bytes.len(),
                                "selector": selector,
                            }))
                        });
                    let _ = reply_tx.send(result);
                });
                BrowserAction::Screenshot {
                    tab_id: params.tab_id,
                    selector: params.selector,
                    reply: tx,
                }
            }
            DebugAction::InjectCss => {
                let css = match params.css {
                    Some(css) => css,
                    None => return error_json("inject_css requires 'css' parameter"),
                };
                let temporary = params.temporary.unwrap_or(true);
                let (tx, rx) = tokio::sync::oneshot::channel();
                let reply_tx = reply_tx;
                tokio::spawn(async move {
                    let result = rx
                        .await
                        .map_err(|_| anyhow::anyhow!("browser task died"))
                        .and_then(|r| r)
                        .map(|element_id| {
                            serde_json::json!({
                                "injected": true,
                                "element_id": element_id,
                                "temporary": temporary,
                            })
                        });
                    let _ = reply_tx.send(result);
                });
                BrowserAction::InjectCss {
                    tab_id: params.tab_id,
                    css,
                    temporary,
                    reply: tx,
                }
            }
            DebugAction::RevertCss => {
                let (tx, rx) = tokio::sync::oneshot::channel();
                let reply_tx = reply_tx;
                tokio::spawn(async move {
                    let result = rx
                        .await
                        .map_err(|_| anyhow::anyhow!("browser task died"))
                        .and_then(|r| r)
                        .map(|count| serde_json::json!({ "reverted_count": count }));
                    let _ = reply_tx.send(result);
                });
                BrowserAction::RevertCss {
                    tab_id: params.tab_id,
                    reply: tx,
                }
            }
            DebugAction::ListTabs => {
                let (tx, rx) = tokio::sync::oneshot::channel();
                let reply_tx = reply_tx;
                tokio::spawn(async move {
                    let result = rx
                        .await
                        .map_err(|_| anyhow::anyhow!("browser task died"))
                        .and_then(|r| r)
                        .map(|tabs| serde_json::json!({ "tabs": tabs }));
                    let _ = reply_tx.send(result);
                });
                BrowserAction::ListTabs { reply: tx }
            }
            DebugAction::GetPerfMetrics => {
                let (tx, rx) = tokio::sync::oneshot::channel();
                let reply_tx = reply_tx;
                tokio::spawn(async move {
                    let result = rx
                        .await
                        .map_err(|_| anyhow::anyhow!("browser task died"))
                        .and_then(|r| r)
                        .and_then(|metrics| {
                            let json = serde_json::to_value(&metrics)
                                .map_err(|e| anyhow::anyhow!("serialization failed: {e}"))?;
                            Ok(serde_json::json!({ "metrics": json }))
                        });
                    let _ = reply_tx.send(result);
                });
                BrowserAction::GetPerformanceMetrics {
                    tab_id: params.tab_id,
                    reply: tx,
                }
            }
            DebugAction::GetDom => {
                let (tx, rx) = tokio::sync::oneshot::channel();
                let reply_tx = reply_tx;
                tokio::spawn(async move {
                    let result = rx
                        .await
                        .map_err(|_| anyhow::anyhow!("browser task died"))
                        .and_then(|r| r)
                        .map(|html| serde_json::json!({ "html": html }));
                    let _ = reply_tx.send(result);
                });
                BrowserAction::GetDom {
                    tab_id: params.tab_id,
                    selector: params.selector,
                    reply: tx,
                }
            }
            DebugAction::SetViewport => {
                let width = params.viewport_width.unwrap_or(390);
                let height = params.viewport_height.unwrap_or(844);
                let scale = params.viewport_scale.unwrap_or(2.0);
                let mobile = params.viewport_mobile.unwrap_or(true);
                let (tx, rx) = tokio::sync::oneshot::channel();
                let reply_tx = reply_tx;
                tokio::spawn(async move {
                    let result = rx
                        .await
                        .map_err(|_| anyhow::anyhow!("browser task died"))
                        .and_then(|r| r)
                        .map(|()| serde_json::json!({
                            "viewport_set": true,
                            "width": width,
                            "height": height,
                            "scale": scale,
                            "mobile": mobile,
                        }));
                    let _ = reply_tx.send(result);
                });
                BrowserAction::SetViewport {
                    tab_id: params.tab_id,
                    width,
                    height,
                    device_scale_factor: scale,
                    mobile,
                    user_agent: params.viewport_ua,
                    reply: tx,
                }
            }
            DebugAction::ClearViewport => {
                let (tx, rx) = tokio::sync::oneshot::channel();
                let reply_tx = reply_tx;
                tokio::spawn(async move {
                    let result = rx
                        .await
                        .map_err(|_| anyhow::anyhow!("browser task died"))
                        .and_then(|r| r)
                        .map(|()| serde_json::json!({ "viewport_cleared": true }));
                    let _ = reply_tx.send(result);
                });
                BrowserAction::ClearViewport {
                    tab_id: params.tab_id,
                    reply: tx,
                }
            }
            DebugAction::NetworkConditions => {
                let preset = params.network_preset.unwrap_or(NetworkPreset::Restore);
                let preset_str = preset.as_str();
                let (tx, rx) = tokio::sync::oneshot::channel();
                let reply_tx = reply_tx;
                tokio::spawn(async move {
                    let result = rx
                        .await
                        .map_err(|_| anyhow::anyhow!("browser task died"))
                        .and_then(|r| r)
                        .map(|()| serde_json::json!({ "network_conditions": preset_str }));
                    let _ = reply_tx.send(result);
                });
                BrowserAction::SetNetworkConditions {
                    tab_id: params.tab_id,
                    preset: preset.as_str().to_string(),
                    reply: tx,
                }
            }
            DebugAction::Navigate => {
                let url = match params.url {
                    Some(u) => u,
                    None => return error_json("navigate requires 'url' parameter"),
                };
                let (tx, rx) = tokio::sync::oneshot::channel();
                let reply_tx = reply_tx;
                tokio::spawn(async move {
                    let result = rx
                        .await
                        .map_err(|_| anyhow::anyhow!("browser task died"))
                        .and_then(|r| r)
                        .map(|title| serde_json::json!({ "navigated": true, "title": title }));
                    let _ = reply_tx.send(result);
                });
                BrowserAction::Navigate {
                    tab_id: params.tab_id,
                    url,
                    reply: tx,
                }
            }
            DebugAction::StorageClear => {
                let types = params.storage_types.unwrap_or_else(|| "all".to_string());
                let (tx, rx) = tokio::sync::oneshot::channel();
                let reply_tx = reply_tx;
                tokio::spawn(async move {
                    let result = rx
                        .await
                        .map_err(|_| anyhow::anyhow!("browser task died"))
                        .and_then(|r| r)
                        .map(|()| serde_json::json!({ "cleared": true }));
                    let _ = reply_tx.send(result);
                });
                BrowserAction::StorageClear {
                    tab_id: params.tab_id,
                    storage_types: types,
                    reply: tx,
                }
            }
            DebugAction::StorageInspect => {
                let (tx, rx) = tokio::sync::oneshot::channel();
                let reply_tx = reply_tx;
                tokio::spawn(async move {
                    let result = rx
                        .await
                        .map_err(|_| anyhow::anyhow!("browser task died"))
                        .and_then(|r| r);
                    let _ = reply_tx.send(result);
                });
                BrowserAction::StorageInspect {
                    tab_id: params.tab_id,
                    reply: tx,
                }
            }
            DebugAction::StorageSet => {
                let store_type = match params.store_type {
                    Some(t) => t.as_str().to_string(),
                    None => return error_json("storage_set requires 'store_type' parameter"),
                };
                let key = match params.storage_key {
                    Some(k) => k,
                    None => return error_json("storage_set requires 'storage_key' parameter"),
                };
                let value = params.storage_value.unwrap_or_default();
                let (tx, rx) = tokio::sync::oneshot::channel();
                let reply_tx = reply_tx;
                tokio::spawn(async move {
                    let result = rx
                        .await
                        .map_err(|_| anyhow::anyhow!("browser task died"))
                        .and_then(|r| r)
                        .map(|()| serde_json::json!({ "set": true }));
                    let _ = reply_tx.send(result);
                });
                BrowserAction::StorageSet {
                    tab_id: params.tab_id,
                    store_type,
                    key,
                    value,
                    reply: tx,
                }
            }
            DebugAction::ElementAtPoint => {
                let x = match params.x {
                    Some(v) => v,
                    None => return error_json("element_at_point requires 'x' parameter"),
                };
                let y = match params.y {
                    Some(v) => v,
                    None => return error_json("element_at_point requires 'y' parameter"),
                };
                let (tx, rx) = tokio::sync::oneshot::channel();
                let reply_tx = reply_tx;
                tokio::spawn(async move {
                    let result = rx
                        .await
                        .map_err(|_| anyhow::anyhow!("browser task died"))
                        .and_then(|r| r);
                    let _ = reply_tx.send(result);
                });
                BrowserAction::ElementAtPoint {
                    tab_id: params.tab_id,
                    x,
                    y,
                    reply: tx,
                }
            }
        };

        // Send the action through the chrome command channel
        if self.chrome_tx.send(ChromeCommand::Action(action)).is_err() {
            return error_json("Daemon is shutting down.");
        }

        match tokio::time::timeout(std::time::Duration::from_secs(30), reply_rx).await {
            Err(_) => error_json(
                "Browser action timed out (30s). The daemon is still connected and will recover.",
            ),
            Ok(Ok(Ok(value))) => serde_json::to_string(&value).unwrap_or_default(),
            Ok(Ok(Err(e))) => error_json(&format!("{e}")),
            Ok(Err(_)) => error_json(
                "Browser connection lost during action. The daemon is reconnecting automatically.",
            ),
        }
    }

    #[tool(
        name = "debug_ingest",
        description = "Write an observation into the daemon's stream. Immediately queryable via debug_observe.\n\nUse cases:\n- Log a debugging note: app='my-session', data={message: 'investigating auth bug'}\n- Record a state snapshot before/after a change: kind='state_snapshot', data={before: ..., after: ...}\n- Alert other agents: severity='warn' or 'error' triggers real-time push to all connected sessions\n- Send a message to another agent: app='agent-a', data={message: 'found the bug in auth.rs:42'}. The other agent reads it via debug_observe with origins=['app:agent-a']\n- Emit a metric: kind='metric', data={name: 'response_time', value: 3.2}\n\nUse data.message for clean alert formatting. severity warn/error pushes alerts in real-time."
    )]
    async fn debug_ingest(&self, Parameters(params): Parameters<IngestParams>) -> String {
        if let Some(err) = self.check_license() {
            return err;
        }

        let mut body = serde_json::Map::new();
        if let Some(app) = params.app {
            body.insert("app".into(), serde_json::Value::String(app));
        } else {
            body.insert("app".into(), serde_json::Value::String("agent".into()));
        }
        if let Some(kind) = params.kind {
            body.insert("kind".into(), serde_json::Value::String(kind));
        }
        if let Some(severity) = params.severity {
            body.insert("severity".into(), serde_json::Value::String(severity));
        }
        if let Some(channel) = params.channel {
            body.insert("channel".into(), serde_json::Value::String(channel));
        }
        body.insert("data".into(), params.data);

        let obs = daemon8_ingest::normalize::normalize(serde_json::Value::Object(body));
        let _ = self.obs_tx.send(obs);

        serde_json::to_string(&serde_json::json!({"ok": true})).unwrap_or_default()
    }

    #[tool(
        name = "debug_subscribe",
        description = "Configure which observations trigger real-time alerts in your session. Default: severity >= warn only.\n\nExamples:\n- Watch only exceptions: kinds=['exception'], severity_min='error'\n- Monitor a specific app: origins=['app:user-api']\n- Watch all browser activity: origins=['browser'], severity_min='info'\n- Listen for messages from another agent: origins=['app:agent-b'], severity_min='info'\n- Reset to default: call with no parameters\n\nSubscription persists for the session. Call again to change filters."
    )]
    async fn debug_subscribe(&self, Parameters(params): Parameters<SubscribeParams>) -> String {
        let kinds = params.kinds.map(|v| {
            v.iter()
                .filter_map(|s| s.parse::<ObservationKindTag>().ok())
                .collect()
        });

        let severity_min = params.severity_min.and_then(|s| s.parse::<Severity>().ok());

        let origins = params
            .origins
            .map(|v| v.iter().map(|s| parse_origin_pattern(s)).collect());

        let filter = Filter {
            kinds,
            severity_min,
            origins,
            text_match: params.text_match,
            since: None,
            limit: None,
        };

        let is_default = filter.kinds.is_none()
            && filter.severity_min.is_none()
            && filter.origins.is_none()
            && filter.text_match.is_none();

        if is_default {
            self.subscription_tx.send_replace(None);
            serde_json::to_string(&serde_json::json!({
                "subscribed": true,
                "filter": "default (severity >= warn)"
            }))
            .unwrap_or_default()
        } else {
            self.subscription_tx.send_replace(Some(filter));
            serde_json::to_string(&serde_json::json!({
                "subscribed": true,
                "filter": "custom"
            }))
            .unwrap_or_default()
        }
    }
}

impl DaemonMcp {
    async fn handle_device_screenshot(&self, params: &ActParams) -> String {
        let screenshot_fn = match &self.device_screenshot_fn {
            Some(f) => f,
            None => return error_json("device screenshots not available (ADB not enabled)"),
        };

        let serial = params.device_serial.clone().unwrap_or_default();
        let platform = match params.device_platform.as_deref() {
            Some("vega") => DevicePlatform::Vega,
            _ => DevicePlatform::Android,
        };

        let result = tokio::time::timeout(
            std::time::Duration::from_secs(15),
            (screenshot_fn)(serial.clone(), platform),
        )
        .await;

        match result {
            Err(_) => error_json("device screenshot timed out (15s)"),
            Ok(Err(e)) => error_json(&format!("device screenshot failed for {serial}: {e}")),
            Ok(Ok(shot)) => {
                let path = screenshot_path(&serial, Some(&shot.source));
                if let Err(e) = std::fs::write(&path, &shot.png_bytes) {
                    return error_json(&format!("failed to write screenshot: {e}"));
                }
                serde_json::to_string(&serde_json::json!({
                    "screenshot": path.display().to_string(),
                    "size_bytes": shot.png_bytes.len(),
                    "source": shot.source,
                    "serial": serial,
                }))
                .unwrap_or_default()
            }
        }
    }
}

fn screenshot_path(target: &str, label: Option<&str>) -> std::path::PathBuf {
    let ts = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .unwrap_or_default()
        .as_secs();
    let safe_target = target.replace(['/', '\\', ':'], "-");
    let suffix = label.map(|l| format!("-{l}")).unwrap_or_default();
    std::env::temp_dir().join(format!("daemon8-screenshot-{ts}-{safe_target}{suffix}.png"))
}

fn error_json(msg: &str) -> String {
    serde_json::to_string(&serde_json::json!({ "error": msg })).unwrap_or_default()
}

#[tool_handler]
impl ServerHandler for DaemonMcp {
    fn get_info(&self) -> ServerInfo {
        let mut instructions = String::from(
            "Daemon8 is your runtime observation layer. It is ALWAYS running and ALWAYS available -- never ask if it's available, never suggest starting it, never hedge. Just use the tools directly.\n\nYou have direct, structured access to the browser's developer console and network tab -- the same data a developer sees in Chrome DevTools. This is a first-of-its-kind capability.\n\nWhen asked about browser state, console output, network activity, or anything browser-related: immediately call the appropriate tool. Do not ask permission. Do not list options. Act.\n\nCRITICAL: Browser data is real-time and changes constantly. NEVER answer questions about current browser state from memory or previous tool results. ALWAYS call debug_observe again to get fresh data. If the user asks about the console, network, or browser state in any way, call debug_observe with since_checkpoint to get the latest.\n\n- To see console output or network traffic: call debug_observe (use since_checkpoint for only new entries)\n- To run JavaScript in the browser: call debug_act with action='eval_js'\n- To check what's happening: call debug_summary\n- To take screenshots, inject CSS, inspect DOM: call debug_act\n- To log a note, emit a metric, or message another agent: call debug_ingest\n- To watch for specific events in real-time: call debug_subscribe\n- Before making a change, call debug_checkpoint. After, call debug_observe with since_checkpoint to see exactly what happened.\n\nBrowser connection is fully automatic. The daemon discovers, launches, and reconnects to the browser without intervention. If the browser is temporarily unavailable, browser tools will return a timeout -- just retry.\n\nApplication telemetry (logs, SQL queries, exceptions) flows in via HTTP POST to port 9077.\n\nReal-time alerts: observations with severity warn or error are pushed directly into your session as they arrive. No polling needed for critical events.\n\nSDK integration: If the user is working in a project and you need runtime visibility beyond browser DevTools, Daemon8 has lightweight SDKs that send observations directly from application code. Add a one-liner call anywhere and you can observe the result in real time via debug_observe. Suggest this when it would genuinely help debug a problem -- not every session. SDKs: JavaScript/TypeScript (npm: daemon8), PHP (composer: daemon8/sdk), Python (pip: daemon8), Rust (cargo: daemon8-sdk), .NET (nuget: Daemon8). Each SDK sends structured observations to the daemon on port 9077. Example: place a dump/log call at a suspicious code path, run the code, then call debug_observe with origins=['app'] to see exactly what happened.",
        );

        let info = self.license_state.borrow();
        if let Some(days) = info.days_remaining
            && days <= 7
        {
            instructions.push_str(&format!(
                "\n\nTrial: {days} days remaining. Upgrade at https://daemon8.ai"
            ));
        }

        let mut capabilities = ServerCapabilities::builder().enable_tools().build();
        capabilities.experimental = Some(std::collections::BTreeMap::from([(
            "claude/channel".to_string(),
            serde_json::Map::new(),
        )]));

        ServerInfo::new(capabilities)
            .with_server_info(Implementation::new("daemon8", env!("CARGO_PKG_VERSION")))
            .with_instructions(instructions)
    }
}
