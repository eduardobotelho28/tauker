import { z } from "zod";
import { hashIp } from "./ip-hash";

export const ANON_COOKIE_NAME = "tauker_anon";
const ANON_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365;
const UNKNOWN_IP = "unknown";

export type Requester =
  | { kind: "user"; userId: string; ipHash: string }
  | { kind: "anon"; anonId: string; ipHash: string };

/**
 * First address of `x-forwarded-for` (the client, as set by the proxy), then `x-real-ip`.
 * On Vercel the platform overwrites these headers, so the client cannot spoof them.
 */
export function getClientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (forwarded) return forwarded;
  return headers.get("x-real-ip")?.trim() || UNKNOWN_IP;
}

export function readCookie(cookieHeader: string | null, name: string): string | null {
  if (!cookieHeader) return null;
  for (const pair of cookieHeader.split(";")) {
    const [key, ...rest] = pair.trim().split("=");
    if (key === name) return decodeURIComponent(rest.join("="));
  }
  return null;
}

export function buildAnonCookie(anonId: string, secure: boolean): string {
  const attributes = [
    `${ANON_COOKIE_NAME}=${anonId}`,
    "Path=/",
    `Max-Age=${ANON_COOKIE_MAX_AGE_SECONDS}`,
    "HttpOnly",
    "SameSite=Lax",
  ];
  if (secure) attributes.push("Secure");
  return attributes.join("; ");
}

type ResolveInput = {
  /** Logged-in user id from the auth session, if any. */
  userId: string | null;
  headers: Headers;
  salt: string;
  secureCookie: boolean;
  newAnonId: () => string;
};

type ResolvedRequester = {
  requester: Requester;
  /** `Set-Cookie` value to send back when a new anonymous id was issued. */
  setCookie: string | null;
};

export function resolveRequester({
  userId,
  headers,
  salt,
  secureCookie,
  newAnonId,
}: ResolveInput): ResolvedRequester {
  const ipHash = hashIp(getClientIp(headers), salt);
  if (userId) return { requester: { kind: "user", userId, ipHash }, setCookie: null };

  // Only ids we issued (uuids) are trusted; anything else gets a fresh one.
  const cookieValue = readCookie(headers.get("cookie"), ANON_COOKIE_NAME);
  if (cookieValue && z.uuid().safeParse(cookieValue).success) {
    return { requester: { kind: "anon", anonId: cookieValue, ipHash }, setCookie: null };
  }

  const anonId = newAnonId();
  return {
    requester: { kind: "anon", anonId, ipHash },
    setCookie: buildAnonCookie(anonId, secureCookie),
  };
}

/** Stable key per requester, for rate limits. */
export function requesterKey(requester: Requester): string {
  return requester.kind === "user" ? `user:${requester.userId}` : `anon:${requester.anonId}`;
}
