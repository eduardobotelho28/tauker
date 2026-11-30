// Entry for the Better Auth CLI only (`npm run auth:generate`); the app uses getAuth().
// The CLI cannot load `server-only` modules, so this builds a config-only instance:
// the postgres client never connects because the CLI only reads the schema.
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { authOptions } from "./src/features/auth/auth.options";

export const auth = betterAuth({
  ...authOptions,
  database: drizzleAdapter(drizzle(postgres("postgres://cli@localhost/cli")), { provider: "pg" }),
});
