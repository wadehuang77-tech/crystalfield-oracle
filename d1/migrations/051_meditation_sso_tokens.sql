-- One-time, short-lived SSO handoff tokens for the AI meditation subdomain.
-- Store only a server-side hash; the raw token is never persisted.
CREATE TABLE IF NOT EXISTS meditation_sso_tokens (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  purpose TEXT NOT NULL DEFAULT 'ai-meditation-login',
  expires_at TEXT NOT NULL,
  used_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_meditation_sso_tokens_expiry
  ON meditation_sso_tokens (expires_at);
