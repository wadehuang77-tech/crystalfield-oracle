CREATE TABLE IF NOT EXISTS chakra_bookings (
  id TEXT PRIMARY KEY,
  user_id TEXT,
  name TEXT NOT NULL,
  contact TEXT NOT NULL,
  preferred_time TEXT NOT NULL,
  note TEXT,
  primary_chakra TEXT NOT NULL,
  secondary_chakra TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_chakra_bookings_created ON chakra_bookings(created_at DESC);
