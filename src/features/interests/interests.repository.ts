import "server-only";
import { eq } from "drizzle-orm";
import type { InterestId } from "@/config/interests";
import { getDb } from "@/lib/db/client";
import { userInterests } from "@/lib/db/schema";

export async function listUserInterestIds(userId: string): Promise<InterestId[]> {
  const rows = await getDb()
    .select({ interestId: userInterests.interestId })
    .from(userInterests)
    .where(eq(userInterests.userId, userId));
  return rows.map((row) => row.interestId);
}

/** Replaces the user's whole selection in one transaction. */
export async function replaceUserInterests(
  userId: string,
  interestIds: readonly InterestId[],
): Promise<void> {
  await getDb().transaction(async (tx) => {
    await tx.delete(userInterests).where(eq(userInterests.userId, userId));
    if (interestIds.length === 0) return;
    await tx
      .insert(userInterests)
      .values(interestIds.map((interestId) => ({ userId, interestId })));
  });
}
