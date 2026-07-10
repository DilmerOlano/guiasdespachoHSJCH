const mysql = require("mysql2/promise");
const { reloadDbFromDisk } = require("../database/connection");
const { getEnv } = require("../config/env");
const { ensureMysqlSecuritySchema } = require("./mysql-schema.service");
const { syncMysqlToLocal } = require("./mysql-sync.service");

let pool = null;
let schemaEnsured = false;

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

async function query(sql, params = []) {
  const poolInstance = getPool();
  if (!schemaEnsured) {
    const connection = await poolInstance.getConnection();
    try {
      await ensureMysqlSecuritySchema(connection);
      schemaEnsured = true;
    } finally {
      connection.release();
    }
  }
  const [rows] = await poolInstance.query(sql, params);
  return rows;
}

async function execute(sql, params = []) {
  const poolInstance = getPool();
  if (!schemaEnsured) {
    const connection = await poolInstance.getConnection();
    try {
      await ensureMysqlSecuritySchema(connection);
      schemaEnsured = true;
    } finally {
      connection.release();
    }
  }
  const [result] = await poolInstance.execute(sql, params);
  return result;
}

async function withTransaction(work) {
  const connection = await getPool().getConnection();
  try {
    if (!schemaEnsured) {
      await ensureMysqlSecuritySchema(connection);
      schemaEnsured = true;
    }
    await connection.beginTransaction();
    const result = await work(connection);
    await connection.commit();
    return result;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

async function refreshLocalCache() {
  const syncResult = await syncMysqlToLocal({ force: true });
  if (syncResult.ok) {
    reloadDbFromDisk();
  }
  return syncResult;
}

module.exports = { execute, query, refreshLocalCache, withTransaction };
