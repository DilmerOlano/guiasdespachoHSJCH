const mysql = require("mysql2/promise");
const { getDb, saveDb } = require("../database/connection");
const { getEnv } = require("../config/env");
const { ensureMysqlSecuritySchema } = require("./mysql-schema.service");

let pool = null;
let lastSyncAt = 0;
let inFlight = null;
let lastSyncStatus = { ok: false, synced: null, error: null, skipped: false, at: null };

const columnDefaults = {
  usuarios: {
    must_change_password: 0
  }
};

function isEnabled() {
  return String(getEnv("MYSQL_SYNC_ENABLED", "true")).toLowerCase() !== "false";
}

function getPool() {
  if (pool) return pool;

  pool = mysql.createPool({
    host: getEnv("MYSQL_HOST", "127.0.0.1"),
    port: Number(getEnv("MYSQL_PORT", "3306")),
    user: getEnv("MYSQL_USER", "root"),
    password: getEnv("MYSQL_PASSWORD", ""),
    database: getEnv("MYSQL_DATABASE", "db_guias_hospital"),
    dateStrings: true,
    waitForConnections: true,
    connectionLimit: 4,
    namedPlaceholders: false
  });

  return pool;
}

async function fetchRows(connection, tableName) {
  const [rows] = await connection.query(`SELECT * FROM ${tableName}`);
  return rows;
}

function normalizeDateTime(value) {
  if (!value) return null;
  if (value instanceof Date) {
    return value.toISOString().slice(0, 19).replace("T", " ");
  }
  return String(value);
}

function runReplace(db, tableName, columns, rows) {
  if (!rows.length) return;

  const placeholders = columns.map(() => "?").join(", ");
  const sql = `INSERT OR REPLACE INTO ${tableName} (${columns.join(", ")}) VALUES (${placeholders})`;
  const stmt = db.prepare(sql);

  rows.forEach((row) => {
    stmt.run(
      columns.map((column) => {
        const value = row[column] ?? columnDefaults[tableName]?.[column] ?? null;
        return value instanceof Date ? normalizeDateTime(value) : value;
      })
    );
  });

  stmt.free();
}

function clearSyncedTables(db) {
  const tablesInDeleteOrder = [
    "items_guia",
    "guias",
    "reportes",
    "auditoria",
    "auth_attempts",
    "establecimientos",
    "origenes",
    "usuarios"
  ];

  tablesInDeleteOrder.forEach((tableName) => {
    db.run(`DELETE FROM ${tableName};`);
  });
}

async function syncMysqlToLocal({ force = false } = {}) {
  if (!isEnabled()) return { ok: false, skipped: true };

  const now = Date.now();
  const minInterval = Number(getEnv("MYSQL_SYNC_INTERVAL_MS", "5000"));
  if (!force && now - lastSyncAt < minInterval) {
    return { ok: true, skipped: true };
  }

  if (inFlight) return inFlight;

  inFlight = (async () => {
    let connection;

    try {
      connection = await getPool().getConnection();
      await ensureMysqlSecuritySchema(connection);

      const [usuarios, origenes, establecimientos, guias, items, reportes, auditoria, authAttempts] = await Promise.all([
        fetchRows(connection, "usuarios"),
        fetchRows(connection, "origenes"),
        fetchRows(connection, "establecimientos"),
        fetchRows(connection, "guias"),
        fetchRows(connection, "items_guia"),
        fetchRows(connection, "reportes"),
        fetchRows(connection, "auditoria"),
        fetchRows(connection, "auth_attempts")
      ]);

      const db = getDb();
      db.run("PRAGMA foreign_keys = OFF;");
      db.run("BEGIN TRANSACTION;");
      clearSyncedTables(db);

      runReplace(db, "usuarios", ["id", "username", "password_hash", "must_change_password", "nombre_completo", "rol", "activo", "creado_en"], usuarios);
      runReplace(db, "origenes", ["id", "codigo", "nombre", "tipo", "distrito", "responsable", "telefono", "activo", "creado_en"], origenes);
      runReplace(
        db,
        "establecimientos",
        ["id", "codigo", "nombre", "tipo", "distrito", "responsable", "telefono", "activo", "creado_por", "creado_en"],
        establecimientos
      );
      runReplace(
        db,
        "guias",
        [
          "id",
          "nro_guia",
          "origen_id",
          "destino_id",
          "fecha_emision",
          "fecha_recojo",
          "recepcionista",
          "nro_item",
          "valorizado",
          "nro_bultos",
          "total_bultos",
          "peso_referencia",
          "estado",
          "motivo_anulacion",
          "usuario_id",
          "impreso_en",
          "impreso_por_id",
          "entregado_en",
          "entregado_por_id",
          "creado_en",
          "actualizado_en"
        ],
        guias
      );
      runReplace(
        db,
        "items_guia",
        ["id", "guia_id", "descripcion", "codigo_producto", "categoria", "cantidad_cajas", "unidades_por_caja", "cantidad", "unidad", "precio_unitario", "orden"],
        items
      );
      runReplace(
        db,
        "reportes",
        ["id", "usuario_id", "fecha_desde", "fecha_hasta", "total_guias", "total_bultos", "valor_total", "formato", "archivo_path", "filtros", "estado", "creado_en"],
        reportes
      );
      runReplace(
        db,
        "auditoria",
        ["id", "usuario_id", "accion", "tabla", "modulo", "nivel", "registro_id", "detalle", "fecha"],
        auditoria
      );
      runReplace(
        db,
        "auth_attempts",
        ["id", "username", "failure_count", "last_failure_at", "lock_until", "last_success_at", "created_en", "actualizado_en"],
        authAttempts
      );

      db.run("COMMIT;");
      db.run("PRAGMA foreign_keys = ON;");
      saveDb();
      lastSyncAt = Date.now();

      lastSyncStatus = {
        ok: true,
        synced: {
          usuarios: usuarios.length,
          origenes: origenes.length,
          establecimientos: establecimientos.length,
          guias: guias.length,
          items: items.length,
          reportes: reportes.length,
          auditoria: auditoria.length,
          auth_attempts: authAttempts.length
        },
        error: null,
        skipped: false,
        at: new Date().toISOString()
      };

      return lastSyncStatus;
    } catch (error) {
      try {
        getDb().run("ROLLBACK;");
        getDb().run("PRAGMA foreign_keys = ON;");
      } catch {
        // Ignore rollback failures; the sync will be retried on the next refresh.
      }

      const message = error?.message || error?.sqlMessage || String(error);
      lastSyncStatus = { ok: false, synced: null, error: message, skipped: false, at: new Date().toISOString() };
      console.warn("[mysql-sync] No se pudo sincronizar MySQL:", message);
      return lastSyncStatus;
    } finally {
      if (connection) connection.release();
      inFlight = null;
    }
  })();

  return inFlight;
}

function getMysqlSyncStatus() {
  return lastSyncStatus;
}

module.exports = { getMysqlSyncStatus, syncMysqlToLocal };
