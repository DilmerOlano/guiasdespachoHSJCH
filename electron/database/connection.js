const path = require("path");
const fs = require("fs");
const initSqlJs = require("sql.js");
const { decryptBinary, encryptBinary } = require("../security/local-crypto");

let electronApp = null;
try {
  ({ app: electronApp } = require("electron"));
} catch {
  electronApp = null;
}

let db;
let SQL;
let dbPath;

function getDatabasePath(baseDir) {
  const filename = process.env.DB_FILENAME || "db_guias_hospital.sqlite";
  const root = baseDir || electronApp?.getPath?.("userData") || process.cwd();
  return path.join(root, filename);
}

async function connectDatabase(baseDir) {
  if (db) return db;

  SQL = await initSqlJs({
    locateFile: (file) => require.resolve(`sql.js/dist/${file}`)
  });

  dbPath = getDatabasePath(baseDir);
  const fileBuffer = fs.existsSync(dbPath) ? decryptBinary(fs.readFileSync(dbPath)) : null;
  db = fileBuffer ? new SQL.Database(fileBuffer) : new SQL.Database();
  db.run("PRAGMA foreign_keys = ON;");
  return db;
}

function getDb() {
  if (!db) {
    throw new Error("Database is not initialized");
  }

  return db;
}

function reloadDbFromDisk() {
  if (!SQL || !dbPath || !fs.existsSync(dbPath)) return db;

  db = new SQL.Database(decryptBinary(fs.readFileSync(dbPath)));
  db.run("PRAGMA foreign_keys = ON;");
  return db;
}

function saveDb() {
  if (!db || !dbPath) return;
  const data = db.export();
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  fs.writeFileSync(dbPath, encryptBinary(Buffer.from(data)));
}

function statement(sql) {
  const database = getDb();

  return {
    run(...params) {
      database.run(sql, params);
      const row = database.exec("SELECT last_insert_rowid() AS id");
      saveDb();
      return { lastInsertRowid: row[0]?.values?.[0]?.[0] || 0 };
    },

    get(...params) {
      const stmt = database.prepare(sql);
      stmt.bind(params);
      const value = stmt.step() ? stmt.getAsObject() : undefined;
      stmt.free();
      return value;
    },

    all(...params) {
      const stmt = database.prepare(sql);
      stmt.bind(params);
      const rows = [];

      while (stmt.step()) {
        rows.push(stmt.getAsObject());
      }

      stmt.free();
      return rows;
    }
  };
}

function resetDatabaseForTests() {
  try {
    db?.close?.();
  } catch {
    // Ignore close failures in tests.
  }
  db = null;
  SQL = null;
  dbPath = null;
}

module.exports = { connectDatabase, getDb, getDatabasePath, reloadDbFromDisk, resetDatabaseForTests, saveDb, statement };
