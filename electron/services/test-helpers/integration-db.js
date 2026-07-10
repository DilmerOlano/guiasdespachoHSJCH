const fs = require("fs");
const os = require("os");
const path = require("path");

async function createIntegrationDb() {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "hsjch-int-"));
  process.env.DB_FILENAME = "integration.sqlite";
  process.env.LOCAL_DATA_ENCRYPTION_KEY = "integration-test-key-with-sufficient-length-123456";

  const rootDir = path.resolve(__dirname, "..", "..", "..");
  const schemaPath = path.join(rootDir, "electron", "database", "schema.sql");
  const schema = fs.readFileSync(schemaPath, "utf8");

  const connection = require("../../database/connection");
  connection.resetDatabaseForTests();

  const db = await connection.connectDatabase(tempDir);
  db.exec(schema);
  db.run("PRAGMA foreign_keys = ON;");
  connection.saveDb();

  return {
    db,
    statement: connection.statement,
    tempDir,
    cleanup() {
      connection.resetDatabaseForTests();
      delete process.env.DB_FILENAME;
      delete process.env.LOCAL_DATA_ENCRYPTION_KEY;
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  };
}

module.exports = { createIntegrationDb };
