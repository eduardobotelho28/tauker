import { defineConfig } from "drizzle-kit";

// drizzle-kit runs outside Next, so it does not load .env on its own.
try {
  process.loadEnvFile();
} catch {
  // No .env file: rely on variables already set in the shell (e.g. CI).
}

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error("DATABASE_URL is not set. See .env.example.");

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/lib/db/schema",
  out: "./drizzle",
  dbCredentials: { url: databaseUrl },
  casing: "snake_case",
  strict: true,
  verbose: true,
});
