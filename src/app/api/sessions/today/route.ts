import { getTodayState } from "@/features/session/session.service";
import { jsonOk } from "@/lib/http/responses";
import { getRequester } from "@/lib/identity/requester";

export async function GET(request: Request) {
  const { requester, setCookie } = await getRequester(request.headers);
  const response = jsonOk(await getTodayState({ requester, now: new Date() }));
  if (setCookie) response.headers.append("Set-Cookie", setCookie);
  return response;
}
