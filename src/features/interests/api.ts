import type { InterestId } from "@/config/interests";
import { apiFetch } from "@/lib/http/api-fetch";
import { interestsResponseSchema } from "./interests.schemas";

export function fetchInterests() {
  return apiFetch("/api/interests", interestsResponseSchema);
}

export function saveInterests(interestIds: InterestId[]) {
  return apiFetch("/api/interests", interestsResponseSchema, {
    method: "PUT",
    body: { interestIds },
  });
}
