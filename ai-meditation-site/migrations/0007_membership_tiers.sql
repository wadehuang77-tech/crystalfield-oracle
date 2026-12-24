ALTER TABLE members ADD COLUMN membership_tier TEXT NOT NULL DEFAULT 'free';
ALTER TABLE members ADD COLUMN monthly_generation_count INTEGER NOT NULL DEFAULT 0;
ALTER TABLE members ADD COLUMN usage_month TEXT;
ALTER TABLE members ADD COLUMN membership_started_at TEXT;
ALTER TABLE members ADD COLUMN membership_expires_at TEXT;
CREATE INDEX IF NOT EXISTS idx_membership_tier ON members(membership_tier);
