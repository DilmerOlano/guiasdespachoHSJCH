CREATE TABLE IF NOT EXISTS schema_migrations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  ejecutado_en TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);
