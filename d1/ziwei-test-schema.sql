-- NEW isolated Ziwei D1 only; never run against an existing database.
CREATE TABLE profiles (
  id                TEXT    PRIMARY KEY,
  name              TEXT,
  email             TEXT    NOT NULL UNIQUE,
  phone             TEXT,
  password_hash     TEXT,
  created_at        TEXT    DEFAULT (datetime('now')),
  updated_at        TEXT    DEFAULT (datetime('now')),
  age               INTEGER,
  gender            TEXT,
  occupation        TEXT,
  healing_interest  TEXT,
  purchased_spreads TEXT    DEFAULT '[]'  -- JSON array
);
CREATE TABLE profile_member_metadata (
  user_id            TEXT PRIMARY KEY,
  google_sub         TEXT,
  email_verified     INTEGER NOT NULL DEFAULT 0 CHECK (email_verified IN (0, 1)),
  display_name       TEXT,
  picture_url        TEXT,
  tarot_usage_count  INTEGER NOT NULL DEFAULT 0 CHECK (tarot_usage_count >= 0),
  created_at         TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at         TEXT NOT NULL DEFAULT (datetime('now')),
  last_login_at      TEXT,
  FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE
);
CREATE TABLE admins (
  id         TEXT PRIMARY KEY,
  email      TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE events (
  id         TEXT PRIMARY KEY,
  user_id    TEXT,
  event_type TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  meta       TEXT NOT NULL DEFAULT '{}'
);
-- 紀錄登入失敗嘗試,用來實作簡易 rate limit。
-- 同一 email 在 15 分鐘內失敗超過 5 次就會被擋。
CREATE TABLE IF NOT EXISTS auth_attempts (
  id          TEXT PRIMARY KEY,
  email       TEXT NOT NULL,
  ip          TEXT,
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_auth_attempts_email   ON auth_attempts(email);
CREATE INDEX IF NOT EXISTS idx_auth_attempts_created ON auth_attempts(created_at);

-- 通用 rate limit 紀錄
-- (scope, rl_key) 的最近一段時間內計數,超過閾值即拒絕

CREATE TABLE IF NOT EXISTS rate_limit_events (
  id         TEXT PRIMARY KEY,
  scope      TEXT NOT NULL,                      -- 'cards-unlock' | 'save-email' | 'signup' | ...
  rl_key     TEXT NOT NULL,                      -- IP 或 email 或 user_id
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_rl_scope_key_created ON rate_limit_events(scope, rl_key, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_rl_created_at        ON rate_limit_events(created_at);

-- 訂單表 — ECPay 金流串接用
--
-- 流程:
--   1. /api/checkout/create-order 建一筆 status='pending' 的訂單,產生 merchant_trade_no
--   2. 前端拿著 ECPay 表單參數跳轉到綠界
--   3. 用戶付款 → 綠界 POST 到 /api/ecpay-webhook → 驗 CheckMacValue → 更新 status='paid' + 解鎖
--   4. 用戶瀏覽器跳回 /checkout/return?order_id=xxx → 輪詢狀態 → 顯示結果

CREATE TABLE IF NOT EXISTS orders (
  id                  TEXT    PRIMARY KEY,        -- UUID
  merchant_trade_no   TEXT    NOT NULL UNIQUE,    -- 給綠界的訂單號(英數字 ≤ 20 chars)
  user_id             TEXT,                       -- 對應 profiles.id (可選,訪客也能買?目前需登入)
  email               TEXT    NOT NULL,
  item_type           TEXT    NOT NULL,           -- 'spread' (未來可能加 'course' / 'product')
  item_id             TEXT    NOT NULL,           -- 例如 'tarot_celtic'
  item_name           TEXT    NOT NULL,           -- 例如 '偉特塔羅 凱爾特十字陣'
  amount              INTEGER NOT NULL,           -- TWD 整數
  status              TEXT    NOT NULL DEFAULT 'pending',  -- pending | paid | failed | cancelled
  ecpay_trade_no      TEXT,                       -- 綠界回傳的 TradeNo
  ecpay_payment_type  TEXT,                       -- Credit / ATM / CVS / BARCODE 等
  raw_callback        TEXT,                       -- 綠界 callback 原始 payload (JSON.stringify)
  created_at          TEXT    NOT NULL DEFAULT (datetime('now')),
  paid_at             TEXT,                       -- 付款成功時的 ISO 時間
  updated_at          TEXT    NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_orders_user            ON orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_email           ON orders(email);
CREATE INDEX IF NOT EXISTS idx_orders_merchant_trade  ON orders(merchant_trade_no);
CREATE INDEX IF NOT EXISTS idx_orders_status_created  ON orders(status, created_at DESC);

-- 005-orders-picks.sql
--
-- 在 orders 表加 picks_payload 欄位,用來保存用戶按下「立即解鎖」當下抽到的牌。
-- 這樣付完款跳回網站時,可以直接還原成「同一組牌 + 完整解析」,
-- 而不是讓用戶重新抽牌(會抽到不一樣的牌,客戶會懷疑被騙)。
--
-- 內容是 JSON array,結構與 spread-unlock 的 picks 相同:
--   [{ "card_key": "...", "position": 1, "reversed": false }, ...]
--
-- nullable — 既有訂單沒這欄位是 OK 的,只是付完款回站要重抽。

ALTER TABLE orders ADD COLUMN picks_payload TEXT;

-- 006-token-generation.sql
--
-- 在 profiles 加 token_generation 欄位,用來實現「主動撤銷 JWT」。
--
-- JWT 本身一旦發出去,簽名有效就一直有效到 exp(7 天)。
-- 沒有這個欄位時:
--   - 用戶重設密碼後,舊裝置上的 JWT 還能繼續用 7 天 → 被釣魚的攻擊者繼續登入
--   - 用戶按「登出」只是清 cookie,JWT 字串本身還有效
--
-- 加了這個欄位後流程是:
--   1. 簽 JWT 時把當前的 token_generation 寫進 payload (gen 欄位)
--   2. readSession 時比對 JWT.gen === profile.token_generation,不一致就拒絕
--   3. 重設密碼成功 → token_generation += 1 → 該用戶所有舊 JWT 立刻失效
--
-- 預設值 0,跟既有 JWT(沒有 gen 欄位)相容(沒帶 gen 視為 0,跟 DB 預設 0 相符)
-- 所以 deploy 後既有用戶不會被踢下線,只有未來 reset password 才會觸發撤銷。

ALTER TABLE profiles ADD COLUMN token_generation INTEGER NOT NULL DEFAULT 0;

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

CREATE TABLE ziwei_test_environment(name TEXT PRIMARY KEY);
INSERT INTO ziwei_test_environment VALUES('ziwei-sandbox');
CREATE TABLE ziwei_test_checkouts(order_id TEXT PRIMARY KEY,trade_no TEXT UNIQUE,response_json TEXT,delay_once INTEGER NOT NULL DEFAULT 0);
CREATE TABLE ziwei_test_callbacks(id TEXT PRIMARY KEY,trade_no TEXT,payload TEXT,validated INTEGER,result TEXT,received_at TEXT DEFAULT CURRENT_TIMESTAMP,processed_at TEXT);
