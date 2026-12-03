import "server-only";
import { randomUUID } from "node:crypto";
import { getAuth } from "@/features/auth/auth";
import { getEnv } from "@/lib/env";
import { resolveRequester } from "./requester.rules";

export type { Requester } from "./requester.rules";
export { requesterKey } from "./requester.rules";

/**
 * Who is calling: the logged-in user, or an anonymous visitor identified by the
 * `tauker_anon` cookie. When `setCookie` is not null the handler must send it back.
 */
export async function getRequester(request: Request) {
  const session = await getAuth().api.getSession({ headers: request.headers });
  return resolveRequester({
    userId: session?.user.id ?? null,
    headers: request.headers,
    salt: getEnv().IP_HASH_SALT,
    secureCookie: process.env.NODE_ENV === "production",
    newAnonId: randomUUID,
  });
}
