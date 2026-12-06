import { afterEach, describe, expect, it, vi } from "vitest";
import { log } from "./log";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("log", () => {
  it("writes one JSON line in production", () => {
    vi.stubEnv("NODE_ENV", "production");
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    log.warn("ai_call_failed", { role: "chat", reason: "timeout" });

    const line = warn.mock.calls[0]?.[0];
    expect(typeof line).toBe("string");
    expect(JSON.parse(String(line))).toMatchObject({
      level: "warn",
      event: "ai_call_failed",
      role: "chat",
      reason: "timeout",
    });
  });

  it("writes errors to console.error, readable in development", () => {
    vi.stubEnv("NODE_ENV", "development");
    const error = vi.spyOn(console, "error").mockImplementation(() => {});

    log.error("cleanup_failed", { step: "sessions" });

    expect(error).toHaveBeenCalledWith("[error] cleanup_failed", { step: "sessions" });
  });
});
