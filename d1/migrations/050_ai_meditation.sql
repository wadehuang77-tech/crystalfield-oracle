CREATE TABLE IF NOT EXISTS ai_meditation_sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT,
  feelings TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  goal TEXT NOT NULL,
  duration_minutes INTEGER NOT NULL,
  title TEXT NOT NULL DEFAULT '',
  script TEXT NOT NULL DEFAULT '',
  audio_r2_key TEXT,
  status TEXT NOT NULL DEFAULT 'processing' CHECK (status IN ('processing','completed','failed','blocked')),
  error_code TEXT,
  is_favorite INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_ai_meditation_user_created ON ai_meditation_sessions(user_id, created_at DESC);
