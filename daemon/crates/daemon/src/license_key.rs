use std::fmt;
use std::str::FromStr;

use serde::{Deserialize, Serialize};

use daemon8_types::CapabilityTier;

/// A validated license key.
///
/// Valid format: `k_` prefix (Pro) or `f_` prefix (Free), 26–30 characters total.
/// `Display` always shows the masked form. `Debug` never reveals the raw value.
/// Serialization is the raw string for wire/storage use.
#[derive(Clone)]
pub(crate) struct LicenseKey(String);

#[cfg(test)]
pub(crate) const TEST_PRO_KEY: &str = "k_testkey12345678901234567";
#[cfg(test)]
pub(crate) const TEST_FREE_KEY: &str = "f_testkey12345678901234567";

impl FromStr for LicenseKey {
    type Err = String;

    fn from_str(s: &str) -> Result<Self, Self::Err> {
        let len = s.len();
        if !(26..=30).contains(&len) {
            return Err(format!(
                "license key must be 26–30 characters, got {len}"
            ));
        }
        if !s.starts_with("k_") && !s.starts_with("f_") {
            return Err(format!(
                "license key must start with 'k_' (Pro) or 'f_' (Free), got {:?}",
                &s[..2.min(s.len())]
            ));
        }
        Ok(Self(s.to_owned()))
    }
}

impl LicenseKey {
    /// Derive the capability tier from the key prefix.
    pub(crate) fn tier(&self) -> CapabilityTier {
        if self.0.starts_with("k_") {
            CapabilityTier::Pro
        } else {
            CapabilityTier::Free
        }
    }

    /// Canonical masked form: first 4 characters followed by `****`.
    pub(crate) fn masked(&self) -> String {
        let prefix = &self.0[..4.min(self.0.len())];
        format!("{prefix}****")
    }

    /// Raw key value. Use only at wire/storage boundaries.
    #[cfg(test)]
    pub(crate) fn as_str(&self) -> &str {
        &self.0
    }
}

impl fmt::Display for LicenseKey {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str(&self.masked())
    }
}

impl fmt::Debug for LicenseKey {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str("LicenseKey([redacted])")
    }
}

impl Serialize for LicenseKey {
    fn serialize<S: serde::Serializer>(&self, s: S) -> Result<S::Ok, S::Error> {
        s.serialize_str(&self.0)
    }
}

impl<'de> Deserialize<'de> for LicenseKey {
    fn deserialize<D: serde::Deserializer<'de>>(d: D) -> Result<Self, D::Error> {
        let raw = String::deserialize(d)?;
        Ok(Self(raw))
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parse_valid_pro_key() {
        let key = LicenseKey::from_str(TEST_PRO_KEY).unwrap();
        assert_eq!(key.tier(), CapabilityTier::Pro);
        assert_eq!(key.masked(), "k_te****");
        assert_eq!(key.as_str(), TEST_PRO_KEY);
    }

    #[test]
    fn parse_valid_free_key() {
        let key = LicenseKey::from_str(TEST_FREE_KEY).unwrap();
        assert_eq!(key.tier(), CapabilityTier::Free);
        assert_eq!(key.masked(), "f_te****");
    }

    #[test]
    fn parse_too_short() {
        assert!(LicenseKey::from_str("k_short").is_err());
    }

    #[test]
    fn parse_too_long() {
        assert!(LicenseKey::from_str("k_12345678901234567890123456789012").is_err());
    }

    #[test]
    fn parse_wrong_prefix() {
        assert!(LicenseKey::from_str("x_testkey1234567890123456").is_err());
    }

    #[test]
    fn display_shows_masked() {
        let key = LicenseKey::from_str(TEST_PRO_KEY).unwrap();
        assert_eq!(format!("{key}"), "k_te****");
    }

    #[test]
    fn debug_shows_redacted() {
        let key = LicenseKey::from_str(TEST_PRO_KEY).unwrap();
        assert_eq!(format!("{key:?}"), "LicenseKey([redacted])");
    }

    #[test]
    fn deserialize_permissive() {
        // Deserialize accepts raw strings without prefix/length validation.
        let raw = r#""anything_goes""#;
        let key: LicenseKey = serde_json::from_str(raw).unwrap();
        assert_eq!(key.as_str(), "anything_goes");
    }

    #[test]
    fn serialize_roundtrip() {
        let key = LicenseKey::from_str(TEST_PRO_KEY).unwrap();
        let json = serde_json::to_string(&key).unwrap();
        assert_eq!(json, format!("\"{}\"", TEST_PRO_KEY));
    }
}
