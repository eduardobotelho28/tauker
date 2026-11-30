import "server-only";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { getEnv } from "@/lib/env";
import * as schema from "@/lib/db/schema";

function createDb() {
  // `prepare: false` keeps the client compatible with Supabase's transaction pooler.
  const client = postgres(getEnv().DATABASE_URL, { prepare: false });
  return drizzle(client, { schema, casing: "snake_case" });
}

type Db = ReturnType<typeof createDb>;

declare global {
  // Reuse one connection pool across hot reloads in development.
  var taukerDb: Db | undefined;
}

export function getDb(): Db {
  globalThis.taukerDb ??= createDb();
  return globalThis.taukerDb;
}
