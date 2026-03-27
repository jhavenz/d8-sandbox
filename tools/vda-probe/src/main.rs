use adb_client::{ADBDeviceExt, server::ADBServer};
use std::net::{Ipv4Addr, SocketAddrV4};

fn main() {
    let addr = SocketAddrV4::new(Ipv4Addr::LOCALHOST, 5037);
    println!("Connecting to VDA server at {addr}...");

    let mut server = ADBServer::new(addr);

    // Step 1: List devices
    println!("\n--- Device List ---");
    match server.devices_long() {
        Ok(devices) if devices.is_empty() => {
            println!("No devices connected.");
            println!("Connect a Fire TV device and run: adb devices");
            return;
        }
        Ok(devices) => {
            for d in &devices {
                println!(
                    "  {} | model: {} | state: {}",
                    d.identifier, d.model, d.state
                );
            }
        }
        Err(e) => {
            eprintln!("Failed to list devices: {e}");
            eprintln!("Is the ADB/VDA server running on port 5037?");
            return;
        }
    }

    // Step 2: Get device handle
    let mut device = match server.get_device() {
        Ok(d) => d,
        Err(e) => {
            eprintln!("Failed to get device: {e}");
            return;
        }
    };

    // Step 3: Verify shell access
    println!("\n--- Shell Test (uname -a) ---");
    let mut uname_out = Vec::new();
    match device.shell_command(&"uname -a", Some(&mut uname_out), None) {
        Ok(_) => println!("  {}", String::from_utf8_lossy(&uname_out).trim()),
        Err(e) => {
            eprintln!("Shell command failed: {e}");
            return;
        }
    }

    // Step 4: Grab 10 lines of loggingctl output
    println!("\n--- loggingctl log (10 lines) ---");
    let mut buf = Vec::new();
    match device.shell_command(
        &"loggingctl log -n 10 -o short_precise",
        Some(&mut buf),
        None,
    ) {
        Ok(_) => {
            let text = String::from_utf8_lossy(&buf);
            for (i, line) in text.lines().enumerate().take(10) {
                println!("  [{:>2}] {line}", i + 1);
            }
        }
        Err(e) => {
            eprintln!("loggingctl failed: {e}");
            eprintln!("Trying fallback: cat /var/log/messages (last 10 lines)");
            let mut fallback = Vec::new();
            match device.shell_command(
                &"tail -n 10 /var/log/messages",
                Some(&mut fallback),
                None,
            ) {
                Ok(_) => {
                    let text = String::from_utf8_lossy(&fallback);
                    for (i, line) in text.lines().enumerate().take(10) {
                        println!("  [{:>2}] {line}", i + 1);
                    }
                }
                Err(e2) => eprintln!("Fallback also failed: {e2}"),
            }
            return;
        }
    }

    println!("\nVDA connectivity: OK");
}
