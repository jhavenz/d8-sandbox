use serde::Serialize;
use serde_json::{json, Value};
use std::sync::LazyLock;

const DEFAULT_URL: &str = "http://127.0.0.1:9077/ingest";

static URL: LazyLock<String> =
    LazyLock::new(|| std::env::var("DAEMON8_URL").unwrap_or_else(|_| DEFAULT_URL.to_string()));

static DEBUG: LazyLock<bool> = LazyLock::new(|| std::env::var("DAEMON8_DEBUG").is_ok());

fn debug_error(msg: &str) {
    if *DEBUG {
        eprintln!("[daemon8] {msg}");
    }
}

#[derive(Debug, Clone, Serialize)]
struct Payload {
    data: Value,
    severity: String,
    app: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    kind: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    channel: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    file: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    line: Option<u32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    function: Option<String>,
}

pub fn send(
    data: Value,
    severity: &str,
    kind: Option<&str>,
    channel: Option<&str>,
    app: Option<&str>,
) -> Result<(), Box<dyn std::error::Error>> {
    _send_with_location(data, severity, kind, channel, app, None, None)
}

#[doc(hidden)]
pub fn _send_with_location(
    data: Value,
    severity: &str,
    kind: Option<&str>,
    channel: Option<&str>,
    app: Option<&str>,
    file: Option<&str>,
    line: Option<u32>,
) -> Result<(), Box<dyn std::error::Error>> {
    let payload = Payload {
        data,
        severity: severity.to_string(),
        app: app.unwrap_or("rust").to_string(),
        kind: kind.map(String::from),
        channel: channel.map(String::from),
        file: file.map(String::from),
        line,
        function: None,
    };

    let body = serde_json::to_vec(&payload)?;

    #[cfg(feature = "blocking")]
    {
        let agent = ureq::Agent::config_builder()
            .timeout_global(Some(std::time::Duration::from_secs(2)))
            .build()
            .new_agent();
        agent
            .post(&*URL)
            .header("Content-Type", "application/json")
            .send(&body)?;
    }

    #[cfg(all(feature = "async", not(feature = "blocking")))]
    {
        let url = URL.clone();
        tokio::spawn(async move {
            let _ = reqwest::Client::new()
                .post(&url)
                .header("Content-Type", "application/json")
                .timeout(std::time::Duration::from_secs(2))
                .body(body)
                .send()
                .await;
        });
    }

    Ok(())
}

pub fn log(message: &str) {
    if let Err(e) = send(json!({"message": message}), "info", None, None, None) {
        debug_error(&e.to_string());
    }
}

pub fn warn(message: &str) {
    if let Err(e) = send(json!({"message": message}), "warn", None, None, None) {
        debug_error(&e.to_string());
    }
}

pub fn error(message: &str) {
    if let Err(e) = send(json!({"message": message}), "error", None, None, None) {
        debug_error(&e.to_string());
    }
}

pub fn query(sql: &str, duration_ms: f64) {
    if let Err(e) = send(
        json!({"sql": sql, "duration_ms": duration_ms}),
        "debug",
        Some("query"),
        None,
        None,
    ) {
        debug_error(&e.to_string());
    }
}

pub fn exception(err: &dyn std::fmt::Display) {
    if let Err(e) = send(
        json!({"message": err.to_string()}),
        "error",
        Some("exception"),
        None,
        None,
    ) {
        debug_error(&e.to_string());
    }
}

/// Send with automatic file/line capture via macro
#[macro_export]
macro_rules! observe {
    ($data:expr) => {
        $crate::_send_with_location($data, "debug", None, None, None, Some(file!()), Some(line!()))
    };
    ($data:expr, $severity:expr) => {
        $crate::_send_with_location($data, $severity, None, None, None, Some(file!()), Some(line!()))
    };
}
