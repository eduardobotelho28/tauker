import { afterEach, describe, expect, it, vi } from "vitest";
import { log } from "@/lib/log";
import { withErrorHandling } from "./with-error-handling";

afterEach(() => vi.restoreAllMocks());

describe("withErrorHandling", () => {
  it("passes the handler's response through", async () => {
    const handler = withErrorHandling(async (status: number) => new Response(null, { status }));
    expect((await handler(204)).status).toBe(204);
  });

  it("turns a thrown error into a generic 500 without leaking its message", async () => {
    const logError = vi.spyOn(log, "error").mockImplementation(() => {});
    const handler = withErrorHandling(async () => {
      throw new Error('relation "secret_table" does not exist');
    });

    const response = await handler();

    expect(response.status).toBe(500);
    const body = await response.json();
    expect(body).toEqual({ error: { code: "INTERNAL_ERROR", message: "Unexpected error" } });
    expect(JSON.stringify(body)).not.toContain("secret_table");
    expect(logError).toHaveBeenCalledWith("unhandled_route_error", { name: "Error" });
  });
});

describe("withErrorHandling and Next's internal errors", () => {
  it("rethrows Next control-flow errors instead of turning them into a 500", async () => {
    const { notFound } = await import("next/navigation");
    const handler = withErrorHandling(async (): Promise<Response> => notFound());
    await expect(handler()).rejects.toThrow();
  });
});
