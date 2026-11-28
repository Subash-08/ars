import "server-only";
import { MongoClient, type Collection } from "mongodb";
import { z } from "zod";
import type { Records } from "./records";

const settings = z.object({
  MONGODB_URI: z.string().regex(/^mongodb(?:\+srv)?:\/\//),
  MONGODB_DB_NAME: z.string().regex(/^[a-zA-Z0-9_-]{1,60}$/),
});

declare global {
  var _mongoClientPromise: Promise<MongoClient> | undefined;
}

export function databaseName() {
  return settings.parse(process.env).MONGODB_DB_NAME;
}

export function mongoClient() {
  if (!globalThis._mongoClientPromise) {
    const env = settings.parse(process.env);
    globalThis._mongoClientPromise = new MongoClient(env.MONGODB_URI, {
      maxPoolSize: 15,
      serverSelectionTimeoutMS: 5000,
      waitQueueTimeoutMS: 3000,
    }).connect().catch((error: unknown) => {
      globalThis._mongoClientPromise = undefined;
      throw error;
    });
  }
  return globalThis._mongoClientPromise;
}

export async function mongoDb() {
  return (await mongoClient()).db(databaseName());
}

export async function records<K extends keyof Records>(name: K): Promise<Collection<Records[K]>> {
  return (await mongoDb()).collection<Records[K]>(name);
}
