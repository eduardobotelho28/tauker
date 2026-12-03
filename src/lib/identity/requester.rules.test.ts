import { describe, expect, it } from "vitest";
import { hashIp } from "./ip-hash";
import {
  ANON_COOKIE_NAME,
  buildAnonCookie,
  getClientIp,
  readCookie,
  requesterKey,
  resolveRequester,
} from "./requester.rules";

const SALT = "test-salt-1234567";
const ANON_ID = "3f0c6a5e-6b1f-4b47-9a51-2b7f4f2d9c11";
const NEW_ID = "9d2b1c3a-1111-4c2d-8e3f-123456789abc";

function headers(init: Record<string, string> = {}) {
  return new Headers(init);
}

function resolve(init: Record<string, string>, userId: string | null = null, secure = false) {
  return resolveRequester({
    userId,
    headers: headers(init),
    salt: SALT,
    secureCookie: secure,
    newAnonId: () => NEW_ID,
  });
}

describe("getClientIp", () => {
  it("uses the first address of x-forwarded-for", () => {
    expect(getClientIp(headers({ "x-forwarded-for": "203.0.113.7, 10.0.0.1" }))).toBe(
      "203.0.113.7",
    );
  });

  it("falls back to x-real-ip, then to a fixed placeholder", () => {
    expect(getClientIp(headers({ "x-real-ip": "198.51.100.4" }))).toBe("198.51.100.4");
    expect(getClientIp(headers({ "x-forwarded-for": " , " }))).toBe("unknown");
    expect(getClientIp(headers())).toBe("unknown");
  });
});

describe("readCookie", () => {
  it("finds a cookie among others", () => {
    expect(readCookie(`a=1; ${ANON_COOKIE_NAME}=${ANON_ID}; b=2`, ANON_COOKIE_NAME)).toBe(ANON_ID);
    expect(readCookie("a=1", ANON_COOKIE_NAME)).toBeNull();
    expect(readCookie(null, ANON_COOKIE_NAME)).toBeNull();
  });
});

describe("buildAnonCookie", () => {
  it("sets the secure attributes and a one-year lifetime", () => {
    expect(buildAnonCookie(ANON_ID, true)).toBe(
      `${ANON_COOKIE_NAME}=${ANON_ID}; Path=/; Max-Age=31536000; HttpOnly; SameSite=Lax; Secure`,
    );
    expect(buildAnonCookie(ANON_ID, false)).not.toContain("Secure");
  });
});

describe("resolveRequester", () => {
  const ip = { "x-forwarded-for": "203.0.113.7" };

  it("identifies a logged-in user without issuing a cookie", () => {
    expect(resolve(ip, "user-1")).toEqual({
      requester: { kind: "user", userId: "user-1", ipHash: hashIp("203.0.113.7", SALT) },
      setCookie: null,
    });
  });

  it("reuses a valid anonymous cookie", () => {
    const result = resolve({ ...ip, cookie: `${ANON_COOKIE_NAME}=${ANON_ID}` });
    expect(result.requester).toEqual({
      kind: "anon",
      anonId: ANON_ID,
      ipHash: hashIp("203.0.113.7", SALT),
    });
    expect(result.setCookie).toBeNull();
  });

  it("issues a new anonymous id when the cookie is missing", () => {
    const result = resolve(ip);
    expect(result.requester).toMatchObject({ kind: "anon", anonId: NEW_ID });
    expect(result.setCookie).toBe(buildAnonCookie(NEW_ID, false));
  });

  it("replaces a tampered cookie value", () => {
    const result = resolve({ ...ip, cookie: `${ANON_COOKIE_NAME}=not-a-uuid` });
    expect(result.requester).toMatchObject({ kind: "anon", anonId: NEW_ID });
    expect(result.setCookie).not.toBeNull();
  });

  it("hashes the IP deterministically and never exposes it", () => {
    const a = resolve(ip).requester.ipHash;
    const b = resolve(ip, "user-1").requester.ipHash;
    expect(a).toBe(b);
    expect(a).not.toContain("203.0.113.7");
  });
});

describe("requesterKey", () => {
  it("namespaces users and anonymous visitors", () => {
    expect(requesterKey({ kind: "user", userId: "u1", ipHash: "h" })).toBe("user:u1");
    expect(requesterKey({ kind: "anon", anonId: ANON_ID, ipHash: "h" })).toBe(`anon:${ANON_ID}`);
  });
});
