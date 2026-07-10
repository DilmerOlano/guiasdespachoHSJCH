const fs = require("fs");
const path = require("path");
const { connectDatabase, saveDb, statement } = require("./connection");
const { runMigrations } = require("./migrations");

function hasColumn(tableName, columnName) {
  const columns = statement(`PRAGMA table_info(${tableName})`).all();
  return columns.some((column) => column.name === columnName);
}

function ensureColumn(tableName, columnName, columnDefinition) {
  if (!hasColumn(tableName, columnName)) {
    statement(`ALTER TABLE ${tableName} ADD COLUMN ${columnDefinition}`).run();
  }
}

function ensureSchemaUpgrades() {
  ensureColumn("establecimientos", "creado_por", "creado_por INTEGER DEFAULT NULL REFERENCES usuarios(id) ON DELETE SET NULL");
  ensureColumn("guias", "motivo_anulacion", "motivo_anulacion TEXT DEFAULT NULL");
  ensureColumn("guias", "impreso_en", "impreso_en TEXT DEFAULT NULL");
  ensureColumn("guias", "impreso_por_id", "impreso_por_id INTEGER DEFAULT NULL REFERENCES usuarios(id) ON DELETE SET NULL");
  ensureColumn("guias", "entregado_en", "entregado_en TEXT DEFAULT NULL");
  ensureColumn("guias", "entregado_por_id", "entregado_por_id INTEGER DEFAULT NULL REFERENCES usuarios(id) ON DELETE SET NULL");
  ensureColumn("guias", "actualizado_en", "actualizado_en TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))");
  ensureColumn("items_guia", "categoria", "categoria TEXT DEFAULT NULL");
  ensureColumn("items_guia", "subtotal", "subtotal REAL NOT NULL DEFAULT 0.00");
  ensureColumn("auditoria", "modulo", "modulo TEXT NOT NULL DEFAULT 'sistema'");
  ensureColumn("auditoria", "nivel", "nivel TEXT NOT NULL DEFAULT 'INFO'");
}

async function initializeDatabase() {
  const db = await connectDatabase();
  const schemaPath = path.join(__dirname, "schema.sql");
  const schema = fs.readFileSync(schemaPath, "utf8");

  db.exec("DROP VIEW IF EXISTS v_guias;");
  db.exec(schema);
  ensureSchemaUpgrades();
  runMigrations(db);
  saveDb();

  const { seedDatabase } = require("./seed-runtime");
  await seedDatabase();

  const { syncMysqlToLocal } = require("../services/mysql-sync.service");
  await syncMysqlToLocal({ force: true });

  return db;
}

module.exports = { initializeDatabase };
