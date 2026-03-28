use std::convert::Infallible;
use std::sync::Arc;
use std::time::Duration;

use axum::extract::{Query, State};
use axum::http::StatusCode;
use axum::response::sse::{Event, KeepAlive, Sse};
use axum::response::{IntoResponse, Json, Response};
use axum::routing::{get, post};
use axum::Router;
use daemonai_chrome::BrowserAction;
use daemonai_mcp::ChromeCommand;
use daemonai_store::StateModel;
use daemonai_types::{Checkpoint, Filter, ObservationKindTag, OriginPattern, Severity};
use serde::Deserialize;
use tokio_stream::wrappers::BroadcastStream;
use tokio_stream::StreamExt;
use tracing::warn;

// ---------------------------------------------------------------------------
// Shared state
// ---------------------------------------------------------------------------

#[derive(Clone)]
pub struct ApiState {
    pub store: Arc<dyn StateModel>,
    pub stream_tx: tokio::sync::broadcast::Sender<String>,
    pub chrome_cmd_tx: tokio::sync::mpsc::UnboundedSender<ChromeCommand>,
}

// ---------------------------------------------------------------------------
// Router constructor
// ---------------------------------------------------------------------------

pub fn api_router(state: ApiState) -> Router {
    Router::new()
        .route("/api/observe", get(handle_observe))
        .route("/api/summary", get(handle_summary))
        .route("/api/connections", get(handle_connections))
        .route("/api/connect", post(handle_connect))
        .route("/api/stream", get(handle_stream))
        .route("/api/chrome/act", post(handle_chrome_act))
        .with_state(state)
}

// ---------------------------------------------------------------------------
// Query params
// ---------------------------------------------------------------------------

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
    pub chrome_endpoint: String,
}

#[derive(Debug, Deserialize)]
pub struct ActRequest {
    pub action: String,
    pub tab_id: Option<String>,
    pub expression: Option<String>,
    pub selector: Option<String>,
    pub css: Option<String>,
    pub temporary: Option<bool>,
}

// ---------------------------------------------------------------------------
// Origin pattern parsing -- mirrors the logic in daemonai-mcp
// ---------------------------------------------------------------------------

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

// ---------------------------------------------------------------------------
// Error response helper
// ---------------------------------------------------------------------------

fn error_json(status: StatusCode, message: impl Into<String>) -> Response {
    let body = serde_json::json!({ "error": message.into() });
    (status, Json(body)).into_response()
}

// ---------------------------------------------------------------------------
// GET /api/observe
// ---------------------------------------------------------------------------

async fn handle_observe(
    State(state): State<ApiState>,
    Query(params): Query<ObserveQueryParams>,
) -> Response {
    // Parse comma-separated kind tags, skipping unrecognised values.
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

    // Parse severity threshold.
    let severity_min = params.severity_min.and_then(|raw| {
        match raw.trim().parse::<Severity>() {
            Ok(sev) => Some(sev),
            Err(e) => {
                warn!("ignoring unknown severity '{}': {}", raw, e);
                None
            }
        }
    });

    // Parse comma-separated origin patterns.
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

// ---------------------------------------------------------------------------
// GET /api/summary
// ---------------------------------------------------------------------------

async fn handle_summary(State(state): State<ApiState>) -> Response {
    match state.store.summary() {
        Ok(summary) => (StatusCode::OK, Json(summary)).into_response(),
        Err(e) => error_json(
            StatusCode::INTERNAL_SERVER_ERROR,
            format!("summary failed: {e}"),
        ),
    }
}

// ---------------------------------------------------------------------------
// GET /api/connections
// ---------------------------------------------------------------------------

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

// ---------------------------------------------------------------------------
// POST /api/connect
// ---------------------------------------------------------------------------

async fn handle_connect(
    State(state): State<ApiState>,
    Json(body): Json<ConnectBody>,
) -> Response {
    let endpoint = body.chrome_endpoint.clone();
    match state.chrome_cmd_tx.send(ChromeCommand::Connect {
        endpoint: body.chrome_endpoint,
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

// ---------------------------------------------------------------------------
// GET /api/stream  (SSE)
// ---------------------------------------------------------------------------

async fn handle_stream(
    State(state): State<ApiState>,
) -> Sse<impl futures::Stream<Item = Result<Event, Infallible>>> {
    let rx = state.stream_tx.subscribe();
    let stream = BroadcastStream::new(rx)
        .filter_map(|result: Result<String, _>| result.ok())
        .map(|data| Ok(Event::default().data(data)));
    Sse::new(stream).keep_alive(KeepAlive::default())
}

// ---------------------------------------------------------------------------
// POST /api/chrome/act
// ---------------------------------------------------------------------------

async fn handle_chrome_act(
    State(state): State<ApiState>,
    Json(req): Json<ActRequest>,
) -> Response {
    match req.action.as_str() {
        "list_tabs" => {
            let (reply_tx, reply_rx) = tokio::sync::oneshot::channel();
            let action = BrowserAction::ListTabs { reply: reply_tx };
            if let Err(e) = state.chrome_cmd_tx.send(ChromeCommand::Action(action)) {
                return error_json(StatusCode::INTERNAL_SERVER_ERROR, format!("send failed: {e}"));
            }
            match tokio::time::timeout(Duration::from_secs(30), reply_rx).await {
                Err(_) => {
                    return error_json(StatusCode::GATEWAY_TIMEOUT, "chrome action timed out (30s)");
                }
                Ok(reply) => match reply {
                    Ok(Ok(tabs)) => {
                        return (StatusCode::OK, Json(serde_json::json!({ "tabs": tabs }))).into_response();
                    }
                    Ok(Err(e)) => {
                        return error_json(StatusCode::INTERNAL_SERVER_ERROR, format!("{e}"));
                    }
                    Err(_) => {
                        return error_json(StatusCode::INTERNAL_SERVER_ERROR, "reply channel closed");
                    }
                }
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
                return error_json(StatusCode::INTERNAL_SERVER_ERROR, format!("send failed: {e}"));
            }
            match tokio::time::timeout(Duration::from_secs(30), reply_rx).await {
                Err(_) => {
                    return error_json(StatusCode::GATEWAY_TIMEOUT, "chrome action timed out (30s)");
                }
                Ok(reply) => match reply {
                    Ok(Ok(result)) => {
                        return (StatusCode::OK, Json(serde_json::json!({ "result": result }))).into_response();
                    }
                    Ok(Err(e)) => {
                        return error_json(StatusCode::INTERNAL_SERVER_ERROR, format!("{e}"));
                    }
                    Err(_) => {
                        return error_json(StatusCode::INTERNAL_SERVER_ERROR, "reply channel closed");
                    }
                }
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
                return error_json(StatusCode::INTERNAL_SERVER_ERROR, format!("send failed: {e}"));
            }
            match tokio::time::timeout(Duration::from_secs(30), reply_rx).await {
                Err(_) => {
                    return error_json(StatusCode::GATEWAY_TIMEOUT, "chrome action timed out (30s)");
                }
                Ok(reply) => match reply {
                    Ok(Ok(bytes)) => {
                        // Save to temp file and return the path
                        let tmp = std::env::temp_dir().join(format!(
                            "daemonai-screenshot-{}.png",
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
                        return (
                            StatusCode::OK,
                            Json(serde_json::json!({
                                "path": tmp.to_string_lossy(),
                                "size_bytes": bytes.len(),
                            })),
                        )
                            .into_response();
                    }
                    Ok(Err(e)) => {
                        return error_json(StatusCode::INTERNAL_SERVER_ERROR, format!("{e}"));
                    }
                    Err(_) => {
                        return error_json(StatusCode::INTERNAL_SERVER_ERROR, "reply channel closed");
                    }
                }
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
                return error_json(StatusCode::INTERNAL_SERVER_ERROR, format!("send failed: {e}"));
            }
            match tokio::time::timeout(Duration::from_secs(30), reply_rx).await {
                Err(_) => {
                    return error_json(StatusCode::GATEWAY_TIMEOUT, "chrome action timed out (30s)");
                }
                Ok(reply) => match reply {
                    Ok(Ok(element_id)) => {
                        return (
                            StatusCode::OK,
                            Json(serde_json::json!({ "element_id": element_id })),
                        )
                            .into_response();
                    }
                    Ok(Err(e)) => {
                        return error_json(StatusCode::INTERNAL_SERVER_ERROR, format!("{e}"));
                    }
                    Err(_) => {
                        return error_json(StatusCode::INTERNAL_SERVER_ERROR, "reply channel closed");
                    }
                }
            }
        }
        "revert_css" => {
            let (reply_tx, reply_rx) = tokio::sync::oneshot::channel();
            let action = BrowserAction::RevertCss {
                tab_id: req.tab_id,
                reply: reply_tx,
            };
            if let Err(e) = state.chrome_cmd_tx.send(ChromeCommand::Action(action)) {
                return error_json(StatusCode::INTERNAL_SERVER_ERROR, format!("send failed: {e}"));
            }
            match tokio::time::timeout(Duration::from_secs(30), reply_rx).await {
                Err(_) => {
                    return error_json(StatusCode::GATEWAY_TIMEOUT, "chrome action timed out (30s)");
                }
                Ok(reply) => match reply {
                    Ok(Ok(count)) => {
                        return (
                            StatusCode::OK,
                            Json(serde_json::json!({ "reverted": count })),
                        )
                            .into_response();
                    }
                    Ok(Err(e)) => {
                        return error_json(StatusCode::INTERNAL_SERVER_ERROR, format!("{e}"));
                    }
                    Err(_) => {
                        return error_json(StatusCode::INTERNAL_SERVER_ERROR, "reply channel closed");
                    }
                }
            }
        }
        "get_perf_metrics" => {
            let (reply_tx, reply_rx) = tokio::sync::oneshot::channel();
            let action = BrowserAction::GetPerformanceMetrics {
                tab_id: req.tab_id,
                reply: reply_tx,
            };
            if let Err(e) = state.chrome_cmd_tx.send(ChromeCommand::Action(action)) {
                return error_json(StatusCode::INTERNAL_SERVER_ERROR, format!("send failed: {e}"));
            }
            match tokio::time::timeout(Duration::from_secs(30), reply_rx).await {
                Err(_) => {
                    return error_json(StatusCode::GATEWAY_TIMEOUT, "chrome action timed out (30s)");
                }
                Ok(reply) => match reply {
                    Ok(Ok(metrics)) => {
                        return (StatusCode::OK, Json(serde_json::json!({ "metrics": metrics }))).into_response();
                    }
                    Ok(Err(e)) => {
                        return error_json(StatusCode::INTERNAL_SERVER_ERROR, format!("{e}"));
                    }
                    Err(_) => {
                        return error_json(StatusCode::INTERNAL_SERVER_ERROR, "reply channel closed");
                    }
                }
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
                return error_json(StatusCode::INTERNAL_SERVER_ERROR, format!("send failed: {e}"));
            }
            match tokio::time::timeout(Duration::from_secs(30), reply_rx).await {
                Err(_) => {
                    return error_json(StatusCode::GATEWAY_TIMEOUT, "chrome action timed out (30s)");
                }
                Ok(reply) => match reply {
                    Ok(Ok(html)) => {
                        return (StatusCode::OK, Json(serde_json::json!({ "html": html }))).into_response();
                    }
                    Ok(Err(e)) => {
                        return error_json(StatusCode::INTERNAL_SERVER_ERROR, format!("{e}"));
                    }
                    Err(_) => {
                        return error_json(StatusCode::INTERNAL_SERVER_ERROR, "reply channel closed");
                    }
                }
            }
        }
        other => {
            error_json(
                StatusCode::BAD_REQUEST,
                format!("unknown action: {other}"),
            )
        }
    }
}
