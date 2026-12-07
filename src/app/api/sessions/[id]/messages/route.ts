import { z } from "zod";
import { sendMessage, type SendResult } from "@/features/session/session.service";
import { sendMessageBodySchema } from "@/features/session/session.schemas";
import { jsonError, jsonOk, parseBody } from "@/lib/http/responses";
import { getRequester } from "@/lib/identity/requester";
import { rateLimitResponse } from "@/lib/rate-limit/rate-limit";
import { withErrorHandling } from "@/lib/http/with-error-handling";

export const POST = withErrorHandling(async function post(
  request: Request,
  { params }: RouteContext<"/api/sessions/[id]/messages">,
) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) return jsonError("SESSION_NOT_FOUND", 404);

  const body = await parseBody(sendMessageBodySchema, request);
  if (!body.ok) return body.response;

  const { requester, setCookie } = await getRequester(request.headers);
  const now = new Date();
  const result = await sendMessage({ requester, sessionId: id, content: body.data.content, now });
  const response = toResponse(result, now);
  if (setCookie) response.headers.append("Set-Cookie", setCookie);
  return response;
});

function toResponse(result: SendResult, now: Date): Response {
  if (result.ok) return jsonOk(result.data);
  switch (result.error) {
    case "not_found":
      return jsonError("SESSION_NOT_FOUND", 404);
    case "rate_limited":
      return rateLimitResponse(result.rateLimit, now);
    case "not_active":
      return jsonError("SESSION_NOT_ACTIVE", 409, "Session does not accept messages");
    case "rejected":
      return jsonError("MESSAGE_REJECTED", 422, "Message rejected by the guard", undefined, {
        reason: result.reason,
        rejectionsLeft: result.rejectionsLeft,
        status: result.status,
      });
    case "ai_unavailable":
      return jsonError("AI_UNAVAILABLE", 503, "Could not reply, try again");
  }
}
