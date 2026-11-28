import "server-only";
import { createHash, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { MongoDBAdapter } from "@auth/mongodb-adapter";
import { cache } from "react";
import { ObjectId, type Collection } from "mongodb";
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { z } from "zod";
import authConfig from "./auth.config";
import { databaseName, mongoClient, mongoDb } from "./lib/mongo";

type Admin = {
  name: string; username: string; passwordHash: string; role: string;
  credentialVersion: string; disabled?: boolean;
};

const deriveKey = promisify(scrypt);
const credentials = z.object({
  username: z.string().trim().toLowerCase().regex(/^[a-z0-9._-]{1,64}$/),
  password: z.string().min(1).max(128),
});

async function consumeLoginAttempt(username: string) {
  const windowMs = 15 * 60_000;
  const window = Math.floor(Date.now() / windowMs);
  const key = createHash("sha256").update(username).digest("hex");
  const attempts = (await mongoDb()).collection<{ _id: string; count: number; expiresAt: Date }>("authRateLimits");
  const result = await attempts.findOneAndUpdate(
    { _id: `admin:${key}:${window}` },
    { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date((window + 1) * windowMs) } },
    { upsert: true, returnDocument: "after" },
  );
  return (result?.count ?? Infinity) <= 10;
}

async function checkPassword(password: string, hash?: string) {
  const [salt, hex] = (hash ?? "").split(":");
  const validHash = /^[a-f0-9]{32}$/.test(salt ?? "") && /^[a-f0-9]{128}$/.test(hex ?? "");
  const expected = validHash ? Buffer.from(hex, "hex") : Buffer.alloc(64);
  const actual = await deriveKey(password, validHash ? salt : "ars-no-account-salt", 64) as Buffer;
  return timingSafeEqual(actual, expected) && validHash;
}

function adminUsers(db: Awaited<ReturnType<typeof mongoDb>>): Collection<Admin> {
  return db.collection<Admin>("users");
}

export const { auth, handlers } = NextAuth({
  ...authConfig,
  trustHost: true,
  adapter: MongoDBAdapter(mongoClient, {
    get databaseName() { return databaseName(); },
  }),
  providers: [
    Credentials({
      credentials: { username: {}, password: { type: "password" } },
      async authorize(raw) {
        const parsed = credentials.safeParse(raw);
        if (!parsed.success || !process.env.AUTH_SECRET || process.env.AUTH_SECRET.length < 32) return null;
        const { username, password } = parsed.data;
        if (!await consumeLoginAttempt(username)) return null;
        const user = await adminUsers(await mongoDb()).findOne({ username });
        const valid = await checkPassword(password, user?.passwordHash);
        if (!valid || !user || user.disabled || user.role !== "admin") return null;
        return { id: user._id.toHexString(), name: user.name, role: user.role, credentialVersion: user.credentialVersion };
      },
    }),
  ],
});

export const currentAdmin = cache(async function () {
  try {
    const session = await auth();
    if (session?.user?.role !== "admin" || !session.user.id || !session.user.credentialVersion || !ObjectId.isValid(session.user.id)) return null;
    const user = await adminUsers(await mongoDb()).findOne({
      _id: new ObjectId(session.user.id),
      role: "admin",
      disabled: { $ne: true },
      credentialVersion: session.user.credentialVersion,
    }, { projection: { name: 1 } });
    return user ? { id: user._id.toHexString(), name: user.name } : null;
  } catch {
    return null;
  }
});
