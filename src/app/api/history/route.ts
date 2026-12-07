import { listHistory } from "@/features/history/history.service";
import { jsonError, jsonOk } from "@/lib/http/responses";
import { getRequester } from "@/lib/identity/requester";
import { withErrorHandling } from "@/lib/http/with-error-handling";

export const GET = withErrorHandling(async function get(request: Request) {
  const { requester, setCookie } = await getRequester(request.headers);
  const result = await listHistory({ requester, now: new Date() });
  const response = result.ok
    ? jsonOk(result.data)
    : jsonError("UNAUTHORIZED", 401, "History requires login");
  if (setCookie) response.headers.append("Set-Cookie", setCookie);
  return response;
});
