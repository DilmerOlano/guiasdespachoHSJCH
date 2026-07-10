const fs = require("fs");
const path = require("path");
const { statement, saveDb } = require("./connection");

function ensureMigrationTable() {
  statement(
    `
      CREATE TABLE IF NOT EXISTS schema_migrations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL UNIQUE,
        ejecutado_en TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
      )
    `
  ).run();
}

function loadMigrationFiles() {
  const dir = path.join(__dirname, "migrations");
  return fs
    .readdirSync(dir)
    .filter((file) => file.endsWith(".sql"))
    .sort()
    .map((file) => ({
      name: file,
      sql: fs.readFileSync(path.join(dir, file), "utf8")
    }));
}

function runMigrations(db) {
  ensureMigrationTable();
  const applied = new Set(statement("SELECT name FROM schema_migrations ORDER BY id").all().map((row) => row.name));
  const migrations = loadMigrationFiles();

  migrations.forEach((migration) => {
    if (applied.has(migration.name)) return;
    db.exec(migration.sql);
    statement("INSERT INTO schema_migrations (name) VALUES (?)").run(migration.name);
  });

  saveDb();
}

module.exports = { runMigrations };
