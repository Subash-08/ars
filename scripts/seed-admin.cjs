const { randomBytes, randomUUID, scryptSync } = require("node:crypto");
const { z } = require("zod");
const { connectDatabase, ensureIndexes } = require("./database.cjs");

const schema = z.object({
  ADMIN_SEED_USERNAME: z.string().trim().toLowerCase().regex(/^[a-z0-9._-]{1,64}$/),
  ADMIN_SEED_NAME: z.string().trim().min(1).max(100).default("ARS Motors Admin"),
  ADMIN_SEED_PASSWORD: z.string().min(12).max(128),
});

async function main() {
  const { client, db } = connectDatabase();
  try {
    const legacy = process.argv.includes("--from-legacy-env");
    const parsed = schema.safeParse({
      ...process.env,
      ...(legacy && {
        ADMIN_SEED_USERNAME: process.env.ADMIN_SEED_USERNAME || "admin",
        ADMIN_SEED_PASSWORD: process.env.ADMIN_SEED_PASSWORD || process.env.ADMIN_PASSWORD,
      }),
    });
    if (!parsed.success) throw new Error("Set ADMIN_SEED_USERNAME and ADMIN_SEED_PASSWORD (12 to 128 characters).");
    const { ADMIN_SEED_USERNAME: username, ADMIN_SEED_NAME: name, ADMIN_SEED_PASSWORD: password } = parsed.data;
    await ensureIndexes(db);
    const users = db.collection("users");
    const existing = await users.findOne({ username }, { projection: { _id: 1, role: 1 } });
    const rotate = process.argv.includes("--rotate-password");
    if (existing && (existing.role !== "admin" || !rotate)) {
      throw new Error("The username already exists. Use --rotate-password to update an existing administrator.");
    }
    const salt = randomBytes(16).toString("hex");
    const passwordHash = `${salt}:${scryptSync(password, salt, 64).toString("hex")}`;
    const now = new Date();
    const values = { username, name, role: "admin", passwordHash, credentialVersion: randomUUID(), updatedAt: now };
    if (existing) {
      const result = await users.updateOne({ _id: existing._id, role: "admin" }, { $set: values });
      if (!result.matchedCount) throw new Error("Administrator changed during the update. Retry the command.");
    } else {
      await users.insertOne({ ...values, createdAt: now });
    }
    console.log(rotate && existing ? "Admin password rotated." : "Admin account created.");
  } finally {
    await client.close();
  }
}

main().catch(error => {
  const message = error?.message ?? "";
  const expected = /^(Set ADMIN_|The username already exists|Administrator changed)/.test(message);
  console.error(expected ? message : `Admin setup failed (${error?.name ?? "Error"}). Check the MongoDB connection and environment.`);
  process.exitCode = 1;
});
