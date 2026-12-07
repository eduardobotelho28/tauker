// Applies the committed migrations (drizzle/) to the production database.
// Usage: npm run db:migrate:prod
// Reads MIGRATION_DATABASE_URL from .env.migrate (git-ignored): Supabase's DIRECT connection
// (port 5432), never the pooler. The app itself keeps using the pooler URL.
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { resolveMigrationTarget } from "./production-url";

const ENV_FILE = ".env.migrate";

function fail(message: string): never {
  process.stderr.write(`${message}\n`);
  process.exit(1);
}

if (existsSync(ENV_FILE)) process.loadEnvFile(ENV_FILE);

const target = resolveMigrationTarget(process.env.MIGRATION_DATABASE_URL);
if (!target.ok) fail(target.error);

process.stdout.write(`Applying migrations to ${target.host}...\n`);
// drizzle.config.ts loads .env, but loadEnvFile never overrides a variable that is already
// set, so DATABASE_URL below wins over the local one.
const result = spawnSync("npx", ["drizzle-kit", "migrate"], {
  stdio: "inherit",
  shell: process.platform === "win32",
  env: { ...process.env, DATABASE_URL: target.url },
});
if (result.status !== 0) fail("Migration failed. Nothing after the failing migration was applied.");
process.stdout.write("\nDone.\n");
