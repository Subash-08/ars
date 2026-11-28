const { loadEnvConfig } = require("@next/env");
const { MongoClient } = require("mongodb");
const { z } = require("zod");

function connectDatabase() {
  loadEnvConfig(process.cwd());
  const env = z.object({
    MONGODB_URI: z.string().regex(/^mongodb(?:\+srv)?:\/\//),
    MONGODB_DB_NAME: z.string().regex(/^[a-zA-Z0-9_-]{1,60}$/),
  }).parse(process.env);
  const client = new MongoClient(env.MONGODB_URI, { serverSelectionTimeoutMS: 8000 });
  return { client, db: client.db(env.MONGODB_DB_NAME) };
}

async function ensureIndexes(db) {
  await Promise.all([
    db.collection("users").createIndex({ username: 1 }, { unique: true, sparse: true }),
    db.collection("users").createIndex({ email: 1 }, { unique: true, sparse: true }),
    db.collection("products").createIndex({ slug: 1 }, { unique: true }),
    db.collection("products").createIndex({ isPublished: 1, order: 1 }),
    db.collection("categories").createIndex({ slug: 1 }, { unique: true }),
    db.collection("categories").createIndex({ name: 1 }, { unique: true }),
    db.collection("offers").createIndex({ isActive: 1, order: 1 }),
    db.collection("banners").createIndex({ isActive: 1, order: 1 }),
    db.collection("customerStories").createIndex({ kind: 1, isActive: 1, order: 1, _id: 1 }),
    db.collection("customerStories").createIndex({ kind: 1, order: 1, _id: 1 }),
    db.collection("leads").createIndex({ createdAt: -1 }),
    db.collection("leads").createIndex({ dedupeKey: 1, createdAt: -1 }, { sparse: true }),
    db.collection("pageViews").createIndex({ createdAt: -1 }),
    db.collection("authRateLimits").createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
  ]);
}

module.exports = { connectDatabase, ensureIndexes };
