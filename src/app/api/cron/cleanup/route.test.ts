import { afterEach, describe, expect, it, vi } from "vitest";
import { runCleanup } from "@/features/maintenance/cleanup.service";
import { GET, POST } from "./route";

vi.mock("@/lib/env", () => ({ getEnv: () => ({ CRON_SECRET: "cron-secret-for-tests" }) }));
vi.mock("@/features/maintenance/cleanup.service", () => ({ runCleanup: vi.fn() }));

afterEach(() => vi.clearAllMocks());

function request(authorization?: string) {
  return new Request("http://localhost/api/cron/cleanup", {
    method: "POST",
    headers: authorization ? { authorization } : {},
  });
}

describe("/api/cron/cleanup", () => {
  it.each([
    ["no header", undefined],
    ["a wrong secret", "Bearer nope"],
    ["the secret without Bearer", "cron-secret-for-tests"],
  ])("returns 401 with %s and does not clean", async (_, authorization) => {
    const response = await POST(request(authorization));
    expect(response.status).toBe(401);
    expect(runCleanup).not.toHaveBeenCalled();
  });

  it("runs the cleanup with the right secret (GET for Vercel Cron, POST manual)", async () => {
    vi.mocked(runCleanup).mockResolvedValue({ anonSessions: 2, rateLimitWindows: 5 });

    for (const handler of [GET, POST]) {
      const response = await handler(request("Bearer cron-secret-for-tests"));
      expect(response.status).toBe(200);
      await expect(response.json()).resolves.toEqual({ anonSessions: 2, rateLimitWindows: 5 });
    }
    expect(runCleanup).toHaveBeenCalledTimes(2);
  });
});
