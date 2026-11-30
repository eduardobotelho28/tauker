import "server-only";
import { randomUUID } from "node:crypto";
import { sql } from "drizzle-orm";
import { getDb } from "@/lib/db/client";
import { rateLimit } from "@/lib/db/schema";

// Atomically counts a request in the key's fixed window, opening a new window when the old one expired.
// `last_request` stores the window start.
export async function incrementRateLimit(key: string, windowMs: number, now: number) {
  const expired = sql`${rateLimit.lastRequest} <= ${now - windowMs}`;
  const [row] = await getDb()
    .insert(rateLimit)
    .values({ id: randomUUID(), key, count: 1, lastRequest: now })
    .onConflictDoUpdate({
      target: rateLimit.key,
      set: {
        count: sql`case when ${expired} then 1 else ${rateLimit.count} + 1 end`,
        lastRequest: sql`case when ${expired} then ${now} else ${rateLimit.lastRequest} end`,
      },
    })
    .returning({ count: rateLimit.count, windowStart: rateLimit.lastRequest });

  if (!row) throw new Error("Rate limit upsert returned no row");
  return row;
}
