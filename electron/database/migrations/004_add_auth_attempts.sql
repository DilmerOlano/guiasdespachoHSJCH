CREATE TABLE IF NOT EXISTS auth_attempts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE COLLATE NOCASE,
  failure_count INTEGER NOT NULL DEFAULT 0,
  last_failure_at TEXT DEFAULT NULL,
  lock_until TEXT DEFAULT NULL,
  last_success_at TEXT DEFAULT NULL,
  created_en TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
  actualizado_en TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE INDEX IF NOT EXISTS idx_auth_attempts_lock_until ON auth_attempts(lock_until);
