pub mod device_manager;
pub mod parser;
pub mod transport;

use std::net::SocketAddrV4;
use std::sync::Arc;

use anyhow::Result;
use daemon8_types::{Capability, Observation};
use tokio::sync::mpsc::UnboundedSender;
use tokio_util::sync::CancellationToken;

use device_manager::DeviceManager;

/// Start the ADB device manager. Discovers devices, detects platform
/// (Android vs Vega), and streams parsed log observations.
///
/// Blocks until cancelled. Returns immediately (Ok) when `capability` is Free tier.
pub async fn connect_and_monitor(
    server_addr: SocketAddrV4,
    scan_interval_secs: u64,
    obs_tx: UnboundedSender<Observation>,
    cancel: CancellationToken,
    capability: Arc<Capability>,
) -> Result<()> {
    let mut mgr = DeviceManager::new(server_addr, obs_tx, cancel, scan_interval_secs, capability);
    mgr.run().await
}
