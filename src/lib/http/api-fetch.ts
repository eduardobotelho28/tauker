import { z } from "zod";
import { ERROR_CODES, type ErrorCode } from "./error-codes";

// Zod probes `new Function` to enable its JIT; the production CSP blocks eval, so the probe
// shows up as a CSP violation in the browser even though Zod catches it. Skip the probe.
z.config({ jitless: true });

export class ApiError extends Error {
  constructor(
    readonly code: ErrorCode,
    readonly status: number,
    message: string,
    /** Seconds from `Retry-After`, when the server sent it (429). */
    readonly retryAfter: number | null = null,
    /** Extra data for some codes; validate it with a schema before use. */
    readonly details: Record<string, unknown> | null = null,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

const errorBodySchema = z.object({
  error: z.object({
    code: z.enum(ERROR_CODES),
    message: z.string(),
    details: z.record(z.string(), z.unknown()).optional(),
  }),
});

type ApiFetchInit = Omit<RequestInit, "body"> & { body?: unknown };

/**
 * Client-side fetch for our API: sends JSON, validates the response with `schema`
 * and turns the standard error body (or anything unexpected) into an `ApiError`.
 */
export async function apiFetch<Schema extends z.ZodType>(
  path: string,
  schema: Schema,
  { body, headers, ...init }: ApiFetchInit = {},
): Promise<z.infer<Schema>> {
  let response: Response;
  try {
    response = await fetch(path, {
      ...init,
      headers: body === undefined ? headers : { "Content-Type": "application/json", ...headers },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError("INTERNAL_ERROR", 0, "Network error");
  }

  const payload: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    const parsed = errorBodySchema.safeParse(payload);
    const retryAfter = Number(response.headers.get("Retry-After")) || null;
    if (parsed.success) {
      const { code, message, details } = parsed.data.error;
      throw new ApiError(code, response.status, message, retryAfter, details ?? null);
    }
    throw new ApiError("INTERNAL_ERROR", response.status, `HTTP ${response.status}`, retryAfter);
  }

  const parsed = schema.safeParse(payload);
  if (!parsed.success) {
    throw new ApiError("INTERNAL_ERROR", response.status, "Unexpected response shape");
  }
  return parsed.data;
}
