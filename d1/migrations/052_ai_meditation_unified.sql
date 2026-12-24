ALTER TABLE ai_meditation_sessions ADD COLUMN voice TEXT NOT NULL DEFAULT 'female';
ALTER TABLE ai_meditation_sessions ADD COLUMN content TEXT NOT NULL DEFAULT '';
ALTER TABLE ai_meditation_sessions ADD COLUMN audio_key TEXT;
CREATE TABLE IF NOT EXISTS ai_meditation_usage (
  user_id TEXT PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
  usage_month TEXT NOT NULL,
  generation_count INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_ai_meditation_sessions_user_favorite
  ON ai_meditation_sessions(user_id, is_favorite, created_at DESC);
