-- Zi Wei paid reports: snapshots are immutable inputs for reproducible reports.
CREATE TABLE IF NOT EXISTS ziwei_chart_snapshots (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  input_json TEXT NOT NULL,
  chart_json TEXT NOT NULL,
  rules_version TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_ziwei_snapshots_user ON ziwei_chart_snapshots(user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS ziwei_entitlements (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  snapshot_id TEXT NOT NULL,
  order_id TEXT NOT NULL,
  scope TEXT NOT NULL CHECK (scope IN ('natal_career','natal_relationship','decade','annual')),
  period_key TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','revoked')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (user_id, snapshot_id, scope, period_key),
  FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE,
  FOREIGN KEY (snapshot_id) REFERENCES ziwei_chart_snapshots(id) ON DELETE CASCADE,
  FOREIGN KEY (order_id) REFERENCES orders(id)
);
CREATE INDEX IF NOT EXISTS idx_ziwei_entitlements_user ON ziwei_entitlements(user_id, status);

CREATE TABLE IF NOT EXISTS ziwei_reports (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  snapshot_id TEXT NOT NULL,
  entitlement_id TEXT NOT NULL,
  report_type TEXT NOT NULL,
  period_key TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','processing','completed','failed')),
  report_json TEXT,
  error_code TEXT,
  lease_until TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (user_id, snapshot_id, report_type, period_key),
  FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE,
  FOREIGN KEY (snapshot_id) REFERENCES ziwei_chart_snapshots(id) ON DELETE CASCADE,
  FOREIGN KEY (entitlement_id) REFERENCES ziwei_entitlements(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_ziwei_reports_user ON ziwei_reports(user_id, updated_at DESC);
