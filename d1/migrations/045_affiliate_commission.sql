CREATE TABLE IF NOT EXISTS affiliate_applications (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL,
  contact_email TEXT NOT NULL,
  remittance_data TEXT NOT NULL,
  consent_at TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected','suspended')),
  reviewed_by TEXT,
  reviewed_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS affiliate_codes (
  id TEXT PRIMARY KEY,
  affiliate_id TEXT NOT NULL UNIQUE,
  user_id TEXT NOT NULL UNIQUE,
  code TEXT NOT NULL UNIQUE,
  active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0,1)),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (affiliate_id) REFERENCES affiliate_applications(id)
);

CREATE TABLE IF NOT EXISTS affiliate_clicks (
  id TEXT PRIMARY KEY,
  affiliate_id TEXT NOT NULL,
  code TEXT NOT NULL,
  clicked_at TEXT NOT NULL DEFAULT (datetime('now')),
  expires_at TEXT NOT NULL,
  user_id TEXT,
  FOREIGN KEY (affiliate_id) REFERENCES affiliate_applications(id)
);

CREATE TABLE IF NOT EXISTS affiliate_attributions (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL UNIQUE,
  affiliate_id TEXT NOT NULL,
  click_id TEXT,
  attributed_at TEXT NOT NULL DEFAULT (datetime('now')),
  expires_at TEXT NOT NULL,
  FOREIGN KEY (order_id) REFERENCES orders(id),
  FOREIGN KEY (affiliate_id) REFERENCES affiliate_applications(id)
);

CREATE TABLE IF NOT EXISTS affiliate_commissions (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL UNIQUE,
  affiliate_id TEXT NOT NULL,
  net_amount INTEGER NOT NULL CHECK (net_amount >= 0),
  rate_bps INTEGER NOT NULL DEFAULT 3000 CHECK (rate_bps = 3000),
  commission_amount INTEGER NOT NULL CHECK (commission_amount >= 0),
  status TEXT NOT NULL CHECK (status IN ('pending','eligible','payable','paid','cancelled','reversed')),
  eligible_at TEXT NOT NULL,
  reversed_amount INTEGER NOT NULL DEFAULT 0 CHECK (reversed_amount >= 0),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (order_id) REFERENCES orders(id),
  FOREIGN KEY (affiliate_id) REFERENCES affiliate_applications(id)
);

CREATE TABLE IF NOT EXISTS affiliate_settlements (
  id TEXT PRIMARY KEY,
  affiliate_id TEXT NOT NULL,
  period TEXT NOT NULL,
  amount INTEGER NOT NULL CHECK (amount >= 0),
  status TEXT NOT NULL CHECK (status IN ('payable','paid')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (affiliate_id, period),
  FOREIGN KEY (affiliate_id) REFERENCES affiliate_applications(id)
);

CREATE TABLE IF NOT EXISTS affiliate_payouts (
  id TEXT PRIMARY KEY,
  settlement_id TEXT NOT NULL UNIQUE,
  amount INTEGER NOT NULL CHECK (amount >= 0),
  paid_at TEXT NOT NULL,
  method TEXT NOT NULL,
  note TEXT,
  operator_id TEXT NOT NULL,
  FOREIGN KEY (settlement_id) REFERENCES affiliate_settlements(id)
);

CREATE TABLE IF NOT EXISTS affiliate_audit_logs (
  id TEXT PRIMARY KEY,
  actor_id TEXT NOT NULL,
  action TEXT NOT NULL,
  target_id TEXT,
  metadata_json TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_affiliate_clicks_lookup ON affiliate_clicks(code, expires_at);
CREATE INDEX IF NOT EXISTS idx_affiliate_commissions_status ON affiliate_commissions(affiliate_id, status, eligible_at);
CREATE INDEX IF NOT EXISTS idx_affiliate_settlements_period ON affiliate_settlements(period, status);
