use std::convert::Infallible;
use std::sync::Arc;
use std::time::Duration;

use axum::Router;
use axum::extract::{Query, State};
use axum::http::StatusCode;
use axum::response::sse::{Event, KeepAlive, Sse};
use axum::response::{IntoResponse, Json, Response};
use axum::routing::{get, post};
use daemon8_chrome::BrowserAction;
use daemon8_mcp::ChromeCommand;
use daemon8_store::StateModel;
use daemon8_types::{Checkpoint, Filter, ObservationKindTag, OriginPattern, Severity};
use serde::Deserialize;
use tokio_stream::StreamExt;
use tokio_stream::wrappers::BroadcastStream;
use tracing::warn;

#[derive(Clone)]
pub struct ApiState {
    pub store: Arc<dyn StateModel>,
    pub stream_tx: tokio::sync::broadcast::Sender<String>,
    pub chrome_cmd_tx: tokio::sync::mpsc::UnboundedSender<ChromeCommand>,
}

pub fn api_router(state: ApiState) -> Router {
    Router::new()
        .route("/api/observe", get(handle_observe))
        .route("/api/summary", get(handle_summary))
        .route("/api/connections", get(handle_connections))
        .route("/api/connect", post(handle_connect))
        .route("/api/stream", get(handle_stream))
        .route("/api/browser/act", post(handle_chrome_act))
        .with_state(state)
}

#[derive(Debug, Deserialize)]
pub struct ObserveQueryParams {
    pub kinds: Option<String>,
    pub severity_min: Option<String>,
    pub origins: Option<String>,
    pub text_match: Option<String>,
    pub since: Option<u64>,
    pub limit: Option<u64>,
}

#[derive(Debug, Deserialize)]
pub struct ConnectBody {
    pub endpoint: String,
}

#[derive(Debug, Deserialize)]
pub struct ActRequest {
    pub action: String,
    pub tab_id: Option<String>,
    pub expression: Option<String>,
    pub selector: Option<String>,
    pub css: Option<String>,
    pub temporary: Option<bool>,
    pub viewport_width: Option<u32>,
    pub viewport_height: Option<u32>,
    pub viewport_scale: Option<f64>,
    pub viewport_mobile: Option<bool>,
    pub viewport_ua: Option<String>,
    pub network_preset: Option<String>,
    pub url: Option<String>,
    pub storage_types: Option<String>,
    pub store_type: Option<String>,
    pub storage_key: Option<String>,
    pub storage_value: Option<String>,
    pub x: Option<f64>,
    pub y: Option<f64>,
}

// Mirrors the equivalent in daemon8-mcp; keep in sync if the pattern syntax changes.
fn parse_origin_pattern(s: &str) -> OriginPattern {
    match s.split_once(':') {
        Some(("app", "*")) | None if s == "app" => OriginPattern::AnyApplication,
        Some(("app", name)) => OriginPattern::ApplicationNamed(name.to_string()),
        Some(("browser", "*")) | None if s == "browser" => OriginPattern::AnyBrowser,
        Some(("browser", tab_id)) => OriginPattern::BrowserTab(tab_id.to_string()),
        Some(("device", "*")) | None if s == "device" => OriginPattern::AnyDevice,
        Some(("device", serial)) => OriginPattern::DeviceSerial(serial.to_string()),
        _ => OriginPattern::ApplicationNamed(s.to_string()),
    }
}

fn error_json(status: StatusCode, message: impl Into<String>) -> Response {
    let body = serde_json::json!({ "error": message.into() });
    (status, Json(body)).into_response()
}

async fn handle_observe(
    State(state): State<ApiState>,
    Query(params): Query<ObserveQueryParams>,
) -> Response {
    let kinds = params.kinds.map(|raw| {
        raw.split(',')
            .filter_map(|s| {
                let s = s.trim();
                match s.parse::<ObservationKindTag>() {
                    Ok(k) => Some(k),
                    Err(e) => {
                        warn!("ignoring unknown kind '{}': {}", s, e);
                        None
                    }
                }
            })
            .collect::<Vec<_>>()
    });

    let severity_min = params
        .severity_min
        .and_then(|raw| match raw.trim().parse::<Severity>() {
            Ok(sev) => Some(sev),
            Err(e) => {
                warn!("ignoring unknown severity '{}': {}", raw, e);
                None
            }
        });

    let origins = params.origins.map(|raw| {
        raw.split(',')
            .map(|s| parse_origin_pattern(s.trim()))
            .collect::<Vec<_>>()
    });

    let filter = Filter {
        kinds,
        severity_min,
        origins,
        text_match: params.text_match,
        since: params.since.map(Checkpoint),
        limit: Some(params.limit.unwrap_or(50).min(500) as usize),
    };

    match state.store.query(&filter) {
        Ok(slice) => (StatusCode::OK, Json(slice)).into_response(),
        Err(e) => error_json(
            StatusCode::INTERNAL_SERVER_ERROR,
            format!("query failed: {e}"),
        ),
    }
}

async fn handle_summary(State(state): State<ApiState>) -> Response {
    match state.store.summary() {
        Ok(summary) => (StatusCode::OK, Json(summary)).into_response(),
        Err(e) => error_json(
            StatusCode::INTERNAL_SERVER_ERROR,
            format!("summary failed: {e}"),
        ),
    }
}

async fn handle_connections(State(state): State<ApiState>) -> Response {
    match state.store.summary() {
        Ok(summary) => {
            let body = serde_json::json!({ "connections": summary.connections });
            (StatusCode::OK, Json(body)).into_response()
        }
        Err(e) => error_json(
            StatusCode::INTERNAL_SERVER_ERROR,
            format!("connections query failed: {e}"),
        ),
    }
}

async fn handle_connect(State(state): State<ApiState>, Json(body): Json<ConnectBody>) -> Response {
    let endpoint = body.endpoint.clone();
    match state.chrome_cmd_tx.send(ChromeCommand::Connect {
        endpoint: body.endpoint,
    }) {
        Ok(()) => {
            let resp = serde_json::json!({
                "status": "connecting",
                "endpoint": endpoint,
            });
            (StatusCode::ACCEPTED, Json(resp)).into_response()
        }
        Err(e) => error_json(
            StatusCode::INTERNAL_SERVER_ERROR,
            format!("failed to send connect command: {e}"),
        ),
    }
}

async fn handle_stream(
    State(state): State<ApiState>,
) -> Sse<impl futures::Stream<Item = Result<Event, Infallible>>> {
    let rx = state.stream_tx.subscribe();
    let stream = BroadcastStream::new(rx)
        .filter_map(|result: Result<String, _>| result.ok())
        .map(|data| Ok(Event::default().data(data)));
    Sse::new(stream).keep_alive(KeepAlive::default())
}

async fn handle_chrome_act(State(state): State<ApiState>, Json(req): Json<ActRequest>) -> Response {
    match req.action.as_str() {
        "list_tabs" => {
            let (reply_tx, reply_rx) = tokio::sync::oneshot::channel();
            let action = BrowserAction::ListTabs { reply: reply_tx };
            if let Err(e) = state.chrome_cmd_tx.send(ChromeCommand::Action(action)) {
                return error_json(
                    StatusCode::INTERNAL_SERVER_ERROR,
                    format!("send failed: {e}"),
                );
            }
            match tokio::time::timeout(Duration::from_secs(30), reply_rx).await {
                Err(_) => error_json(
                    StatusCode::GATEWAY_TIMEOUT,
                    "browser action timed out (30s)",
                ),
                Ok(reply) => match reply {
                    Ok(Ok(tabs)) => {
                        (StatusCode::OK, Json(serde_json::json!({ "tabs": tabs }))).into_response()
                    }
                    Ok(Err(e)) => error_json(StatusCode::INTERNAL_SERVER_ERROR, format!("{e}")),
                    Err(_) => error_json(StatusCode::INTERNAL_SERVER_ERROR, "reply channel closed"),
                },
            }
        }
        "eval_js" => {
            let expression = match req.expression {
                Some(expr) => expr,
                None => return error_json(StatusCode::BAD_REQUEST, "missing 'expression' field"),
            };
            let (reply_tx, reply_rx) = tokio::sync::oneshot::channel();
            let action = BrowserAction::EvalJs {
                tab_id: req.tab_id,
                expression,
                reply: reply_tx,
            };
            if let Err(e) = state.chrome_cmd_tx.send(ChromeCommand::Action(action)) {
                return error_json(
                    StatusCode::INTERNAL_SERVER_ERROR,
                    format!("send failed: {e}"),
                );
            }
            match tokio::time::timeout(Duration::from_secs(30), reply_rx).await {
                Err(_) => error_json(
                    StatusCode::GATEWAY_TIMEOUT,
                    "browser action timed out (30s)",
                ),
                Ok(reply) => match reply {
                    Ok(Ok(result)) => (
                        StatusCode::OK,
                        Json(serde_json::json!({ "result": result })),
                    )
                        .into_response(),
                    Ok(Err(e)) => error_json(StatusCode::INTERNAL_SERVER_ERROR, format!("{e}")),
                    Err(_) => error_json(StatusCode::INTERNAL_SERVER_ERROR, "reply channel closed"),
                },
            }
        }
        "screenshot" => {
            let (reply_tx, reply_rx) = tokio::sync::oneshot::channel();
            let action = BrowserAction::Screenshot {
                tab_id: req.tab_id,
                selector: req.selector,
                reply: reply_tx,
            };
            if let Err(e) = state.chrome_cmd_tx.send(ChromeCommand::Action(action)) {
                return error_json(
                    StatusCode::INTERNAL_SERVER_ERROR,
                    format!("send failed: {e}"),
                );
            }
            match tokio::time::timeout(Duration::from_secs(30), reply_rx).await {
                Err(_) => error_json(
                    StatusCode::GATEWAY_TIMEOUT,
                    "browser action timed out (30s)",
                ),
                Ok(reply) => match reply {
                    Ok(Ok(bytes)) => {
                        let tmp = std::env::temp_dir().join(format!(
                            "daemon8-screenshot-{}.png",
                            std::time::SystemTime::now()
                                .duration_since(std::time::UNIX_EPOCH)
                                .unwrap_or_default()
                                .as_millis()
                        ));
                        if let Err(e) = std::fs::write(&tmp, &bytes) {
                            return error_json(
                                StatusCode::INTERNAL_SERVER_ERROR,
                                format!("failed to write screenshot: {e}"),
                            );
                        }
                        (
                            StatusCode::OK,
                            Json(serde_json::json!({
                                "path": tmp.to_string_lossy(),
                                "size_bytes": bytes.len(),
                            })),
                        )
                            .into_response()
                    }
                    Ok(Err(e)) => error_json(StatusCode::INTERNAL_SERVER_ERROR, format!("{e}")),
                    Err(_) => error_json(StatusCode::INTERNAL_SERVER_ERROR, "reply channel closed"),
                },
            }
        }
        "inject_css" => {
            let css = match req.css {
                Some(css) => css,
                None => return error_json(StatusCode::BAD_REQUEST, "missing 'css' field"),
            };
            let (reply_tx, reply_rx) = tokio::sync::oneshot::channel();
            let action = BrowserAction::InjectCss {
                tab_id: req.tab_id,
                css,
                temporary: req.temporary.unwrap_or(true),
                reply: reply_tx,
            };
            if let Err(e) = state.chrome_cmd_tx.send(ChromeCommand::Action(action)) {
                return error_json(
                    StatusCode::INTERNAL_SERVER_ERROR,
                    format!("send failed: {e}"),
                );
            }
            match tokio::time::timeout(Duration::from_secs(30), reply_rx).await {
                Err(_) => error_json(
                    StatusCode::GATEWAY_TIMEOUT,
                    "browser action timed out (30s)",
                ),
                Ok(reply) => match reply {
                    Ok(Ok(element_id)) => (
                        StatusCode::OK,
                        Json(serde_json::json!({ "element_id": element_id })),
                    )
                        .into_response(),
                    Ok(Err(e)) => error_json(StatusCode::INTERNAL_SERVER_ERROR, format!("{e}")),
                    Err(_) => error_json(StatusCode::INTERNAL_SERVER_ERROR, "reply channel closed"),
                },
            }
        }
        "revert_css" => {
            let (reply_tx, reply_rx) = tokio::sync::oneshot::channel();
            let action = BrowserAction::RevertCss {
                tab_id: req.tab_id,
                reply: reply_tx,
            };
            if let Err(e) = state.chrome_cmd_tx.send(ChromeCommand::Action(action)) {
                return error_json(
                    StatusCode::INTERNAL_SERVER_ERROR,
                    format!("send failed: {e}"),
                );
            }
            match tokio::time::timeout(Duration::from_secs(30), reply_rx).await {
                Err(_) => error_json(
                    StatusCode::GATEWAY_TIMEOUT,
                    "browser action timed out (30s)",
                ),
                Ok(reply) => match reply {
                    Ok(Ok(count)) => (
                        StatusCode::OK,
                        Json(serde_json::json!({ "reverted": count })),
                    )
                        .into_response(),
                    Ok(Err(e)) => error_json(StatusCode::INTERNAL_SERVER_ERROR, format!("{e}")),
                    Err(_) => error_json(StatusCode::INTERNAL_SERVER_ERROR, "reply channel closed"),
                },
            }
        }
        "get_perf_metrics" => {
            let (reply_tx, reply_rx) = tokio::sync::oneshot::channel();
            let action = BrowserAction::GetPerformanceMetrics {
                tab_id: req.tab_id,
                reply: reply_tx,
            };
            if let Err(e) = state.chrome_cmd_tx.send(ChromeCommand::Action(action)) {
                return error_json(
                    StatusCode::INTERNAL_SERVER_ERROR,
                    format!("send failed: {e}"),
                );
            }
            match tokio::time::timeout(Duration::from_secs(30), reply_rx).await {
                Err(_) => error_json(
                    StatusCode::GATEWAY_TIMEOUT,
                    "browser action timed out (30s)",
                ),
                Ok(reply) => match reply {
                    Ok(Ok(metrics)) => (
                        StatusCode::OK,
                        Json(serde_json::json!({ "metrics": metrics })),
                    )
                        .into_response(),
                    Ok(Err(e)) => error_json(StatusCode::INTERNAL_SERVER_ERROR, format!("{e}")),
                    Err(_) => error_json(StatusCode::INTERNAL_SERVER_ERROR, "reply channel closed"),
                },
            }
        }
        "get_dom" => {
            let (reply_tx, reply_rx) = tokio::sync::oneshot::channel();
            let action = BrowserAction::GetDom {
                tab_id: req.tab_id,
                selector: req.selector,
                reply: reply_tx,
            };
            if let Err(e) = state.chrome_cmd_tx.send(ChromeCommand::Action(action)) {
                return error_json(
                    StatusCode::INTERNAL_SERVER_ERROR,
                    format!("send failed: {e}"),
                );
            }
            match tokio::time::timeout(Duration::from_secs(30), reply_rx).await {
                Err(_) => error_json(
                    StatusCode::GATEWAY_TIMEOUT,
                    "browser action timed out (30s)",
                ),
                Ok(reply) => match reply {
                    Ok(Ok(html)) => {
                        (StatusCode::OK, Json(serde_json::json!({ "html": html }))).into_response()
                    }
                    Ok(Err(e)) => error_json(StatusCode::INTERNAL_SERVER_ERROR, format!("{e}")),
                    Err(_) => error_json(StatusCode::INTERNAL_SERVER_ERROR, "reply channel closed"),
                },
            }
        }
        "set_viewport" => {
            let width = req.viewport_width.unwrap_or(390);
            let height = req.viewport_height.unwrap_or(844);
            let scale = req.viewport_scale.unwrap_or(2.0);
            let mobile = req.viewport_mobile.unwrap_or(true);
            let (tx, rx) = tokio::sync::oneshot::channel();
            let action = BrowserAction::SetViewport {
                tab_id: req.tab_id,
                width,
                height,
                device_scale_factor: scale,
                mobile,
                user_agent: req.viewport_ua,
                reply: tx,
            };
            if let Err(e) = state.chrome_cmd_tx.send(ChromeCommand::Action(action)) {
                return error_json(
                    StatusCode::INTERNAL_SERVER_ERROR,
                    format!("send failed: {e}"),
                );
            }
            match tokio::time::timeout(Duration::from_secs(30), rx).await {
                Err(_) => error_json(StatusCode::GATEWAY_TIMEOUT, "timed out"),
                Ok(reply) => match reply {
                    Ok(Ok(())) => (
                        StatusCode::OK,
                        Json(serde_json::json!({
                            "viewport_set": true,
                            "width": width,
                            "height": height,
                            "scale": scale,
                            "mobile": mobile,
                        })),
                    )
                        .into_response(),
                    Ok(Err(e)) => error_json(StatusCode::INTERNAL_SERVER_ERROR, format!("{e}")),
                    Err(_) => error_json(StatusCode::INTERNAL_SERVER_ERROR, "reply channel closed"),
                },
            }
        }
        "clear_viewport" => {
            let (tx, rx) = tokio::sync::oneshot::channel();
            let action = BrowserAction::ClearViewport {
                tab_id: req.tab_id,
                reply: tx,
            };
            if let Err(e) = state.chrome_cmd_tx.send(ChromeCommand::Action(action)) {
                return error_json(
                    StatusCode::INTERNAL_SERVER_ERROR,
                    format!("send failed: {e}"),
                );
            }
            match tokio::time::timeout(Duration::from_secs(30), rx).await {
                Err(_) => error_json(StatusCode::GATEWAY_TIMEOUT, "timed out"),
                Ok(reply) => match reply {
                    Ok(Ok(())) => (
                        StatusCode::OK,
                        Json(serde_json::json!({ "viewport_cleared": true })),
                    )
                        .into_response(),
                    Ok(Err(e)) => error_json(StatusCode::INTERNAL_SERVER_ERROR, format!("{e}")),
                    Err(_) => error_json(StatusCode::INTERNAL_SERVER_ERROR, "reply channel closed"),
                },
            }
        }
        "navigate" => {
            let url = match req.url {
                Some(url) => url,
                None => return error_json(StatusCode::BAD_REQUEST, "missing 'url' field"),
            };
            let (tx, rx) = tokio::sync::oneshot::channel();
            let action = BrowserAction::Navigate {
                tab_id: req.tab_id,
                url,
                reply: tx,
            };
            if let Err(e) = state.chrome_cmd_tx.send(ChromeCommand::Action(action)) {
                return error_json(
                    StatusCode::INTERNAL_SERVER_ERROR,
                    format!("send failed: {e}"),
                );
            }
            match tokio::time::timeout(Duration::from_secs(30), rx).await {
                Err(_) => error_json(StatusCode::GATEWAY_TIMEOUT, "timed out"),
                Ok(reply) => match reply {
                    Ok(Ok(final_url)) => (
                        StatusCode::OK,
                        Json(serde_json::json!({ "navigated": true, "url": final_url })),
                    )
                        .into_response(),
                    Ok(Err(e)) => error_json(StatusCode::INTERNAL_SERVER_ERROR, format!("{e}")),
                    Err(_) => error_json(StatusCode::INTERNAL_SERVER_ERROR, "reply channel closed"),
                },
            }
        }
        "network_conditions" => {
            let (tx, rx) = tokio::sync::oneshot::channel();
            let action = BrowserAction::SetNetworkConditions {
                tab_id: req.tab_id,
                preset: req.network_preset.unwrap_or_else(|| "restore".to_string()),
                reply: tx,
            };
            if let Err(e) = state.chrome_cmd_tx.send(ChromeCommand::Action(action)) {
                return error_json(
                    StatusCode::INTERNAL_SERVER_ERROR,
                    format!("send failed: {e}"),
                );
            }
            match tokio::time::timeout(Duration::from_secs(30), rx).await {
                Err(_) => error_json(StatusCode::GATEWAY_TIMEOUT, "timed out"),
                Ok(reply) => match reply {
                    Ok(Ok(())) => (StatusCode::OK, Json(serde_json::json!({ "status": "ok" })))
                        .into_response(),
                    Ok(Err(e)) => error_json(StatusCode::INTERNAL_SERVER_ERROR, format!("{e}")),
                    Err(_) => error_json(StatusCode::INTERNAL_SERVER_ERROR, "reply channel closed"),
                },
            }
        }
        "storage_clear" => {
            let (tx, rx) = tokio::sync::oneshot::channel();
            let action = BrowserAction::StorageClear {
                tab_id: req.tab_id,
                storage_types: req.storage_types.unwrap_or_else(|| "all".to_string()),
                reply: tx,
            };
            if let Err(e) = state.chrome_cmd_tx.send(ChromeCommand::Action(action)) {
                return error_json(
                    StatusCode::INTERNAL_SERVER_ERROR,
                    format!("send failed: {e}"),
                );
            }
            match tokio::time::timeout(Duration::from_secs(30), rx).await {
                Err(_) => error_json(StatusCode::GATEWAY_TIMEOUT, "timed out"),
                Ok(reply) => match reply {
                    Ok(Ok(())) => (StatusCode::OK, Json(serde_json::json!({ "cleared": true })))
                        .into_response(),
                    Ok(Err(e)) => error_json(StatusCode::INTERNAL_SERVER_ERROR, format!("{e}")),
                    Err(_) => error_json(StatusCode::INTERNAL_SERVER_ERROR, "reply channel closed"),
                },
            }
        }
        "storage_inspect" => {
            let (tx, rx) = tokio::sync::oneshot::channel();
            let action = BrowserAction::StorageInspect {
                tab_id: req.tab_id,
                reply: tx,
            };
            if let Err(e) = state.chrome_cmd_tx.send(ChromeCommand::Action(action)) {
                return error_json(
                    StatusCode::INTERNAL_SERVER_ERROR,
                    format!("send failed: {e}"),
                );
            }
            match tokio::time::timeout(Duration::from_secs(30), rx).await {
                Err(_) => error_json(StatusCode::GATEWAY_TIMEOUT, "timed out"),
                Ok(reply) => match reply {
                    Ok(Ok(data)) => (StatusCode::OK, Json(data)).into_response(),
                    Ok(Err(e)) => error_json(StatusCode::INTERNAL_SERVER_ERROR, format!("{e}")),
                    Err(_) => error_json(StatusCode::INTERNAL_SERVER_ERROR, "reply channel closed"),
                },
            }
        }
        "storage_set" => {
            let (tx, rx) = tokio::sync::oneshot::channel();
            let action = BrowserAction::StorageSet {
                tab_id: req.tab_id,
                store_type: req.store_type.unwrap_or_else(|| "localstorage".to_string()),
                key: req.storage_key.unwrap_or_default(),
                value: req.storage_value.unwrap_or_default(),
                reply: tx,
            };
            if let Err(e) = state.chrome_cmd_tx.send(ChromeCommand::Action(action)) {
                return error_json(
                    StatusCode::INTERNAL_SERVER_ERROR,
                    format!("send failed: {e}"),
                );
            }
            match tokio::time::timeout(Duration::from_secs(30), rx).await {
                Err(_) => error_json(StatusCode::GATEWAY_TIMEOUT, "timed out"),
                Ok(reply) => match reply {
                    Ok(Ok(())) => {
                        (StatusCode::OK, Json(serde_json::json!({ "set": true }))).into_response()
                    }
                    Ok(Err(e)) => error_json(StatusCode::INTERNAL_SERVER_ERROR, format!("{e}")),
                    Err(_) => error_json(StatusCode::INTERNAL_SERVER_ERROR, "reply channel closed"),
                },
            }
        }
        "element_at_point" => {
            let (tx, rx) = tokio::sync::oneshot::channel();
            let action = BrowserAction::ElementAtPoint {
                tab_id: req.tab_id,
                x: req.x.unwrap_or(0.0),
                y: req.y.unwrap_or(0.0),
                reply: tx,
            };
            if let Err(e) = state.chrome_cmd_tx.send(ChromeCommand::Action(action)) {
                return error_json(
                    StatusCode::INTERNAL_SERVER_ERROR,
                    format!("send failed: {e}"),
                );
            }
            match tokio::time::timeout(Duration::from_secs(30), rx).await {
                Err(_) => error_json(StatusCode::GATEWAY_TIMEOUT, "timed out"),
                Ok(reply) => match reply {
                    Ok(Ok(data)) => (StatusCode::OK, Json(data)).into_response(),
                    Ok(Err(e)) => error_json(StatusCode::INTERNAL_SERVER_ERROR, format!("{e}")),
                    Err(_) => error_json(StatusCode::INTERNAL_SERVER_ERROR, "reply channel closed"),
                },
            }
        }
        other => error_json(StatusCode::BAD_REQUEST, format!("unknown action: {other}")),
    }
}
