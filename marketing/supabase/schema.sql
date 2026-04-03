-- Daemon8 license management schema
-- Run against both dev and prod Supabase instances

CREATE TABLE IF NOT EXISTS daemon8_licenses (
  id TEXT PRIMARY KEY,                    -- "k_" + random 24 chars
  email TEXT NOT NULL,
  machine_id TEXT,                        -- null until first activation
  stripe_customer_id TEXT,
  stripe_subscription_id TEXT,
  created_at TEXT NOT NULL,               -- ISO 8601
  expires_at TEXT NOT NULL,               -- ISO 8601 date (YYYY-MM-DD)
  activated_at TEXT                        -- null until first activation
);

CREATE INDEX IF NOT EXISTS idx_licenses_email ON daemon8_licenses(email);
CREATE INDEX IF NOT EXISTS idx_licenses_stripe_sub ON daemon8_licenses(stripe_subscription_id);

-- RLS: service role key bypasses RLS, so these policies are for
-- authenticated users accessing their own licenses via the dashboard.
ALTER TABLE daemon8_licenses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own licenses"
  ON daemon8_licenses FOR SELECT
  USING (email = auth.jwt() ->> 'email');

-- Waitlist for non-macOS visitors
CREATE TABLE IF NOT EXISTS daemon8_waitlist (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL UNIQUE,
  platform TEXT NOT NULL,                 -- 'windows', 'linux', 'other'
  confirmed BOOLEAN NOT NULL DEFAULT false,
  token TEXT NOT NULL UNIQUE,             -- random UUID, confirmation link
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  confirmed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_waitlist_token ON daemon8_waitlist(token);
CREATE INDEX IF NOT EXISTS idx_waitlist_email ON daemon8_waitlist(email);
