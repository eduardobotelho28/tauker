// Deletes anonymous sessions older than ANON_RETENTION_HOURS and finished rate limit windows.
// Usage: npm run db:cleanup   (same function as POST /api/cron/cleanup)
import { runCleanup } from "@/features/maintenance/cleanup.service";

const result = await runCleanup(new Date());
process.stdout.write(
  `Deleted ${result.anonSessions} anonymous session(s) and ${result.rateLimitWindows} rate limit window(s).\n`,
);
process.exit(0);
