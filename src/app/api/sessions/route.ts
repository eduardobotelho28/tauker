import { startSession } from "@/features/session/session.service";
import { startSessionBodySchema } from "@/features/session/session.schemas";
import { jsonError, jsonOk, parseBody } from "@/lib/http/responses";
import { getRequester } from "@/lib/identity/requester";
import { rateLimitResponse } from "@/lib/rate-limit/rate-limit";
import { withErrorHandling } from "@/lib/http/with-error-handling";

export const POST = withErrorHandling(async function post(request: Request) {
  const body = await parseBody(startSessionBodySchema, request);
  if (!body.ok) return body.response;

  const { requester, setCookie } = await getRequester(request.headers);
  const now = new Date();
  const result = await startSession({ requester, ...body.data, now, random: Math.random });
  const response = toResponse(result, now);
  if (setCookie) response.headers.append("Set-Cookie", setCookie);
  return response;
});

function toResponse(result: Awaited<ReturnType<typeof startSession>>, now: Date): Response {
  if (result.ok) return jsonOk(result.data, { status: 201 });
  switch (result.error) {
    case "rate_limited":
      return rateLimitResponse(result.rateLimit, now);
    case "already_started":
      return jsonError(
        "SESSION_ALREADY_TODAY",
        409,
        `Next session available at ${result.nextAvailableAt.toISOString()}`,
      );
    case "ai_unavailable":
      return jsonError("AI_UNAVAILABLE", 503, "Could not start the conversation, try again");
  }
}
