import type { z } from "zod";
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

/** Reads and validates a JSON body; on failure returns a ready 400 response. */
export async function parseBody<Schema extends z.ZodType>(
  schema: Schema,
  request: Request,
): Promise<ParsedBody<z.infer<Schema>>> {
  let raw: unknown;
  try {
    raw = await request.json();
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
