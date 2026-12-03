import { integer, pgTable, primaryKey, text, timestamp } from "drizzle-orm/pg-core";

// App-level rate limits (messages, session start, evaluation, AI budget).
// Separate from Better Auth's `rate_limit` table, which only covers auth routes.
export const rateLimits = pgTable(
  "rate_limits",
  {
    key: text().notNull(),
    windowStart: timestamp({ withTimezone: true }).notNull(),
    count: integer().notNull().default(0),
  },
  (table) => [primaryKey({ columns: [table.key, table.windowStart] })],
);
