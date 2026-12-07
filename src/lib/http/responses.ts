import type { z } from "zod";
import { MAX_JSON_BODY_BYTES } from "@/config/limits";
import type { ErrorCode } from "./error-codes";

/** `details` carries extra machine-readable data for a specific code (e.g. MESSAGE_REJECTED). */
export type ErrorBody = {
  error: { code: ErrorCode; message: string; details?: Record<string, unknown> };
};

export function jsonOk<T>(data: T, init?: ResponseInit): Response {
  return Response.json(data, init);
}

export function jsonError(
  code: ErrorCode,
  status: number,
  message: string = code,
  headers?: HeadersInit,
  details?: Record<string, unknown>,
): Response {
  const body: ErrorBody = { error: { code, message, ...(details ? { details } : {}) } };
  return Response.json(body, { status, headers });
}

type ParsedBody<T> = { ok: true; data: T } | { ok: false; response: Response };

function isJson(request: Request): boolean {
  const contentType = request.headers.get("content-type") ?? "";
  return contentType.split(";")[0]?.trim().toLowerCase() === "application/json";
}

/**
 * Reads and validates a JSON body; on failure returns a ready error response.
 * Requiring `application/json` means a cross-site form cannot post here: browsers only send
 * that content type after a CORS preflight, which this API never approves.
 */
export async function parseBody<Schema extends z.ZodType>(
  schema: Schema,
  request: Request,
): Promise<ParsedBody<z.infer<Schema>>> {
  if (!isJson(request)) {
    return {
      ok: false,
      response: jsonError("VALIDATION_ERROR", 415, "Content-Type must be application/json"),
    };
  }
  if (Number(request.headers.get("content-length")) > MAX_JSON_BODY_BYTES) {
    return { ok: false, response: jsonError("VALIDATION_ERROR", 413, "Body too large") };
  }

  // The header can be missing or wrong (chunked uploads), so the real size is checked too.
  const text = await request.text();
  if (new TextEncoder().encode(text).length > MAX_JSON_BODY_BYTES) {
    return { ok: false, response: jsonError("VALIDATION_ERROR", 413, "Body too large") };
  }

  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, response: jsonError("VALIDATION_ERROR", 400, "Body must be valid JSON") };
  }

  const result = schema.safeParse(raw);
  if (!result.success) {
    const message = result.error.issues
      .map((issue) => `${issue.path.join(".") || "body"}: ${issue.message}`)
      .join("; ");
    return { ok: false, response: jsonError("VALIDATION_ERROR", 400, message) };
  }
  return { ok: true, data: result.data };
}
