import { z } from "zod";
import { evaluateSession, type EvaluateResult } from "@/features/evaluation/evaluation.service";
import { jsonError, jsonOk } from "@/lib/http/responses";
import { getRequester } from "@/lib/identity/requester";
import { rateLimitResponse } from "@/lib/rate-limit/rate-limit";
import { withErrorHandling } from "@/lib/http/with-error-handling";

export const POST = withErrorHandling(async function post(
  request: Request,
  { params }: RouteContext<"/api/sessions/[id]/evaluation">,
) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) return jsonError("SESSION_NOT_FOUND", 404);

  const { requester, setCookie } = await getRequester(request.headers);
  const now = new Date();
  const response = toResponse(await evaluateSession({ requester, sessionId: id, now }), now);
  if (setCookie) response.headers.append("Set-Cookie", setCookie);
  return response;
});

function toResponse(result: EvaluateResult, now: Date): Response {
  if (result.ok) return jsonOk(result.data);
  switch (result.error) {
    case "not_found":
      return jsonError("SESSION_NOT_FOUND", 404);
    case "rate_limited":
      return rateLimitResponse(result.rateLimit, now);
    case "not_ready":
      return jsonError("SESSION_NOT_ACTIVE", 409, "Session is not ready to be evaluated");
    case "evaluation_failed":
      return jsonError("EVALUATION_FAILED", 502, "The judge could not evaluate, try again");
  }
}
