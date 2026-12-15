import { saveInterestsBodySchema } from "@/features/interests/interests.schemas";
import { getInterests, saveInterests } from "@/features/interests/interests.service";
import { jsonError, jsonOk, parseBody } from "@/lib/http/responses";
import { getRequester } from "@/lib/identity/requester";
import { withErrorHandling } from "@/lib/http/with-error-handling";

export const GET = withErrorHandling(async function get(request: Request) {
  const { requester, setCookie } = await getRequester(request.headers);
  const result = await getInterests(requester);
  return respond(result, setCookie);
});

export const PUT = withErrorHandling(async function put(request: Request) {
  const body = await parseBody(saveInterestsBodySchema, request);
  if (!body.ok) return body.response;

  const { requester, setCookie } = await getRequester(request.headers);
  const result = await saveInterests(requester, body.data.interestIds);
  return respond(result, setCookie);
});

function respond(result: Awaited<ReturnType<typeof getInterests>>, setCookie: string | null) {
  const response = result.ok
    ? jsonOk(result.data)
    : jsonError("UNAUTHORIZED", 401, "Interests require login");
  if (setCookie) response.headers.append("Set-Cookie", setCookie);
  return response;
}
