import { z } from "zod";
import { getHistoryDetail, type HistoryDetailResult } from "@/features/history/history.service";
import { jsonError, jsonOk } from "@/lib/http/responses";
import { getRequester } from "@/lib/identity/requester";
import { withErrorHandling } from "@/lib/http/with-error-handling";

export const GET = withErrorHandling(async function get(
  request: Request,
  { params }: RouteContext<"/api/history/[id]">,
) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) return jsonError("SESSION_NOT_FOUND", 404);

  const { requester, setCookie } = await getRequester(request.headers);
  const response = toResponse(
    await getHistoryDetail({ requester, sessionId: id, now: new Date() }),
  );
  if (setCookie) response.headers.append("Set-Cookie", setCookie);
  return response;
});

function toResponse(result: HistoryDetailResult): Response {
  if (result.ok) return jsonOk(result.data);
  if (result.error === "unauthorized") {
    return jsonError("UNAUTHORIZED", 401, "History requires login");
  }
  return jsonError("SESSION_NOT_FOUND", 404);
}
