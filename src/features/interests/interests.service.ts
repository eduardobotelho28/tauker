import "server-only";
import type { InterestId } from "@/config/interests";
import type { Requester } from "@/lib/identity/requester";
import type { InterestsResponse } from "./interests.schemas";
import * as repo from "./interests.repository";

export type InterestsResult =
  { ok: true; data: InterestsResponse } | { ok: false; error: "unauthorized" };

/** Interests are an account setting: anonymous visitors have none. */
export async function getInterests(requester: Requester): Promise<InterestsResult> {
  if (requester.kind !== "user") return { ok: false, error: "unauthorized" };
  return { ok: true, data: { interestIds: await repo.listUserInterestIds(requester.userId) } };
}

export async function saveInterests(
  requester: Requester,
  interestIds: readonly InterestId[],
): Promise<InterestsResult> {
  if (requester.kind !== "user") return { ok: false, error: "unauthorized" };
  await repo.replaceUserInterests(requester.userId, interestIds);
  return { ok: true, data: { interestIds: [...interestIds] } };
}
