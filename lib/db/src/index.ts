import { drizzle } from "drizzle-orm/neon-http";
import { neon } from "@neondatabase/serverless";
import * as schema from "./schema";

function connect(url: string) {
  return drizzle(neon(url), { schema });
}

let db: ReturnType<typeof connect> | undefined;

export function getDb() {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) throw new Error("DATABASE_URL is not configured");
  return db ??= connect(url);
}

export * from "./schema";
