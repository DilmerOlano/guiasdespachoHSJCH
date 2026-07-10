const { connectDatabase } = require("./connection");
const { runMigrations } = require("./migrations");

async function main() {
  const db = await connectDatabase(process.cwd());
  runMigrations(db);
  console.log("Migraciones aplicadas correctamente.");
}

main();
