-- Financial safeguards for future site-wide referral settlement.
-- Apply only through the existing migration process; do not run against production here.

CREATE TABLE IF NOT EXISTS payment_ledger (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL,
  event_type TEXT NOT NULL CHECK (event_type IN ('payment_succeeded','payment_failed','payment_cancelled','refund','reversal')),
  amount INTEGER NOT NULL CHECK (amount >= 0),
  currency TEXT NOT NULL DEFAULT 'TWD',
  provider_reference TEXT,
  idempotency_key TEXT NOT NULL UNIQUE,
  payload_json TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (order_id) REFERENCES orders(id)
);

CREATE INDEX IF NOT EXISTS idx_payment_ledger_order ON payment_ledger(order_id, created_at);
CREATE INDEX IF NOT EXISTS idx_payment_ledger_type ON payment_ledger(event_type, created_at);

CREATE TABLE IF NOT EXISTS payment_adjustments (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL,
  ledger_id TEXT NOT NULL,
  adjustment_type TEXT NOT NULL CHECK (adjustment_type IN ('partial_refund','full_refund','reversal')),
  amount INTEGER NOT NULL CHECK (amount > 0),
  provider_reference TEXT NOT NULL UNIQUE,
  actor_id TEXT,
  note TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (order_id) REFERENCES orders(id),
  FOREIGN KEY (ledger_id) REFERENCES payment_ledger(id)
);

CREATE INDEX IF NOT EXISTS idx_payment_adjustments_order ON payment_adjustments(order_id, created_at);

-- Existing payment handlers remain the source of truth; these idempotent triggers
-- ensure every successful order and tarot recurring charge is also ledgered.
CREATE TRIGGER IF NOT EXISTS trg_orders_paid_to_ledger
AFTER UPDATE OF status ON orders
WHEN NEW.status = 'paid' AND OLD.status <> 'paid'
BEGIN
  INSERT OR IGNORE INTO payment_ledger
    (id, order_id, event_type, amount, provider_reference, idempotency_key, payload_json)
  VALUES
    ('order-paid-' || NEW.id, NEW.id, 'payment_succeeded', NEW.amount, NEW.ecpay_trade_no,
     'order-paid:' || NEW.id, NULL);
END;

CREATE TRIGGER IF NOT EXISTS trg_subscription_charge_to_ledger
AFTER INSERT ON subscription_charges
WHEN NEW.status = 'paid' AND EXISTS (SELECT 1 FROM orders WHERE merchant_trade_no = NEW.merchant_trade_no)
BEGIN
  INSERT OR IGNORE INTO payment_ledger
    (id, order_id, event_type, amount, provider_reference, idempotency_key, payload_json)
  VALUES
    ('subscription-paid-' || NEW.id,
     (SELECT id FROM orders WHERE merchant_trade_no = NEW.merchant_trade_no LIMIT 1),
     'payment_succeeded', NEW.amount, NEW.ecpay_trade_no,
     'subscription-paid:' || NEW.idempotency_key, NULL);
END;
