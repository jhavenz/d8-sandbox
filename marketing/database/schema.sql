-- Daemon8 database schema
-- Reference for Laravel migrations

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL UNIQUE,
  name TEXT,
  avatar_url TEXT,
  provider TEXT NOT NULL,                 -- 'google' or 'github'
  provider_id TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(provider, provider_id)
);

CREATE TABLE IF NOT EXISTS licenses (
  id TEXT PRIMARY KEY,                    -- "k_" + random 24 chars
  user_id UUID NOT NULL REFERENCES users(id),
  email TEXT NOT NULL,                    -- denormalized for validate endpoint
  machine_id TEXT,                        -- null until first activation, SHA-256 hex
  stripe_customer_id TEXT,
  stripe_subscription_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at DATE NOT NULL,
  activated_at TIMESTAMPTZ,
  last_verified_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_licenses_user_id ON licenses(user_id);
CREATE INDEX IF NOT EXISTS idx_licenses_email ON licenses(email);
CREATE INDEX IF NOT EXISTS idx_licenses_stripe_sub ON licenses(stripe_subscription_id);

CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id),
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);

CREATE TABLE IF NOT EXISTS waitlist (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL UNIQUE,
  platform TEXT NOT NULL,                 -- 'windows', 'linux', 'other'
  confirmed BOOLEAN NOT NULL DEFAULT false,
  token TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  confirmed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_waitlist_token ON waitlist(token);
CREATE INDEX IF NOT EXISTS idx_waitlist_email ON waitlist(email);
