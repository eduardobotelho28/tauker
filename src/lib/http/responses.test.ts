import { describe, expect, it } from "vitest";
import { z } from "zod";
import { MAX_JSON_BODY_BYTES } from "@/config/limits";
import { jsonError, jsonOk, parseBody } from "./responses";

const schema = z.object({ content: z.string().min(2) });

function request(body: string, contentType: string | null = "application/json") {
  return new Request("http://localhost/api/x", {
    method: "POST",
    body,
    headers: contentType ? { "content-type": contentType } : {},
  });
}

describe("parseBody", () => {
  it("returns typed data for a valid body", async () => {
    const result = await parseBody(schema, request(JSON.stringify({ content: "hello" })));
    expect(result).toEqual({ ok: true, data: { content: "hello" } });
  });

  it("answers 400 VALIDATION_ERROR for an invalid body", async () => {
    const result = await parseBody(schema, request(JSON.stringify({ content: "h" })));
    if (result.ok) throw new Error("expected failure");
    expect(result.response.status).toBe(400);
    const body = await result.response.json();
    expect(body.error.code).toBe("VALIDATION_ERROR");
    expect(body.error.message).toContain("content");
  });

  it("answers 400 for malformed JSON", async () => {
    const result = await parseBody(schema, request("{oops"));
    if (result.ok) throw new Error("expected failure");
    expect(result.response.status).toBe(400);
  });
});

describe("parseBody: content type and size", () => {
  const valid = JSON.stringify({ content: "hello" });

  it("accepts application/json with a charset", async () => {
    const result = await parseBody(schema, request(valid, "application/json; charset=utf-8"));
    expect(result.ok).toBe(true);
  });

  it.each([null, "text/plain", "application/x-www-form-urlencoded", "multipart/form-data"])(
    "refuses Content-Type %s with 415 (cross-site forms cannot send JSON)",
    async (contentType) => {
      const result = await parseBody(schema, request(valid, contentType));
      if (result.ok) throw new Error("expected failure");
      expect(result.response.status).toBe(415);
    },
  );

  it("refuses a body over MAX_JSON_BODY_BYTES with 413", async () => {
    const big = JSON.stringify({ content: "a".repeat(MAX_JSON_BODY_BYTES) });
    const result = await parseBody(schema, request(big));
    if (result.ok) throw new Error("expected failure");
    expect(result.response.status).toBe(413);
  });

  it("refuses early when Content-Length already says it is too big", async () => {
    const req = new Request("http://localhost/api/x", {
      method: "POST",
      body: valid,
      headers: {
        "content-type": "application/json",
        "content-length": String(MAX_JSON_BODY_BYTES + 1),
      },
    });
    const result = await parseBody(schema, req);
    if (result.ok) throw new Error("expected failure");
    expect(result.response.status).toBe(413);
  });
});

describe("jsonOk / jsonError", () => {
  it("serializes data and the standard error format", async () => {
    expect(await jsonOk({ a: 1 }).json()).toEqual({ a: 1 });

    const error = jsonError("SESSION_NOT_FOUND", 404, "No session", { "X-Test": "1" });
    expect(error.status).toBe(404);
    expect(error.headers.get("X-Test")).toBe("1");
    expect(await error.json()).toEqual({
      error: { code: "SESSION_NOT_FOUND", message: "No session" },
    });
  });

  it("adds details only when given", async () => {
    const error = jsonError("MESSAGE_REJECTED", 422, "Rejected", undefined, { reason: "spam" });
    expect(await error.json()).toEqual({
      error: { code: "MESSAGE_REJECTED", message: "Rejected", details: { reason: "spam" } },
    });
  });
});
