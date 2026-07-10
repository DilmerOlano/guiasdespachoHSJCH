const fs = require("fs");
const path = require("path");
const { connectDatabase, getDatabasePath, saveDb } = require("./connection");
const { runMigrations } = require("./migrations");
const { seedDatabase } = require("./seed-runtime");

async function main() {
  const schemaPath = path.join(__dirname, "schema.sql");
  const schema = fs.readFileSync(schemaPath, "utf8");
  const db = await connectDatabase(process.cwd());
  db.exec(schema);
  runMigrations(db);
  await seedDatabase(db);
  saveDb();
  console.log(`Base inicializada en ${getDatabasePath(process.cwd())}`);
}

main();
