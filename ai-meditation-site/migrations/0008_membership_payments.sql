CREATE TABLE IF NOT EXISTS membership_subscriptions (
  id TEXT PRIMARY KEY,
  member_id TEXT NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  plan_code TEXT NOT NULL CHECK (plan_code IN ('general','premium','vip')),
  amount INTEGER NOT NULL,
  merchant_trade_no TEXT NOT NULL UNIQUE,
  ecpay_trade_no TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  cancel_requested INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_membership_active_member ON membership_subscriptions(member_id) WHERE status = 'active';
CREATE TABLE IF NOT EXISTS membership_payment_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  merchant_trade_no TEXT NOT NULL,
  event_key TEXT NOT NULL,
  payload TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(merchant_trade_no, event_key)
);
