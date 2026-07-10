const { connectDatabase, getDatabasePath, saveDb } = require("./connection");
const { seedDatabase } = require("./seed-runtime");

async function main() {
  const db = await connectDatabase(process.cwd());
  await seedDatabase(db);
  saveDb();
  console.log(`Seeds aplicados en ${getDatabasePath(process.cwd())}`);
}

main();
