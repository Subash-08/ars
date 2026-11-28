const { connectDatabase, ensureIndexes } = require("./database.cjs");

async function main() {
  const { client, db } = connectDatabase();
  try {
    await ensureIndexes(db);
    console.log("MongoDB indexes verified.");
  } finally { await client.close(); }
}

main().catch(error => {
  console.error(`MongoDB index setup failed (${error.name}). Check connectivity and database permissions.`);
  process.exitCode = 1;
});
