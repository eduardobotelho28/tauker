const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "[::1]", "0.0.0.0"]);
// Supabase's transaction pooler: fine for the app, but it cannot run migrations.
const POOLER_PORT = "6543";

export type MigrationTarget =
  { ok: true; url: string; host: string } | { ok: false; error: string };

/**
 * Validates the production migration URL before anything touches a database: it must be a
 * Postgres URL, point to a remote host and use the direct connection (not the pooler).
 */
export function resolveMigrationTarget(value: string | undefined): MigrationTarget {
  if (!value) {
    return { ok: false, error: "MIGRATION_DATABASE_URL is not set. Put it in .env.migrate." };
  }

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return { ok: false, error: "MIGRATION_DATABASE_URL is not a valid URL." };
  }

  if (url.protocol !== "postgres:" && url.protocol !== "postgresql:") {
    return {
      ok: false,
      error: "MIGRATION_DATABASE_URL must start with postgres:// or postgresql://.",
    };
  }
  if (LOCAL_HOSTS.has(url.hostname)) {
    return {
      ok: false,
      error: "MIGRATION_DATABASE_URL points to this machine; use npm run db:migrate for local.",
    };
  }
  if (url.port === POOLER_PORT || url.hostname.includes("pooler.supabase.com")) {
    return {
      ok: false,
      error:
        "MIGRATION_DATABASE_URL is the pooler; migrations need the direct connection (port 5432).",
    };
  }
  return { ok: true, url: value, host: url.host };
}
