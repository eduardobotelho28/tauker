import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AiUnavailableError, generateReply } from "@/lib/ai/generate";
import type { Message, PracticeSession } from "@/lib/db/schema";
import type { Requester } from "@/lib/identity/requester";
import { consumeRateLimit } from "@/lib/rate-limit/rate-limit";
import * as repo from "./session.repository";
import { getTodayState, startSession } from "./session.service";

vi.mock("./session.repository", () => ({
  findSessionOnDate: vi.fn(),
  findLastSessionStart: vi.fn(),
  findLatestOwnSession: vi.fn(),
  findRecentTopicIds: vi.fn(),
  insertSession: vi.fn(),
  deleteSession: vi.fn(),
  updateSession: vi.fn(),
  insertMessage: vi.fn(),
  listMessages: vi.fn(),
  findUserTimezone: vi.fn(),
  updateUserPreferences: vi.fn(),
}));
vi.mock("@/lib/rate-limit/rate-limit", () => ({ consumeRateLimit: vi.fn() }));
vi.mock("@/lib/ai/generate", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/ai/generate")>();
  return { ...actual, generateReply: vi.fn() };
});

const NOW = new Date("2026-12-03T15:00:00Z");
const TZ = "America/Sao_Paulo";
const anon: Requester = { kind: "anon", anonId: "anon-1", ipHash: "ip-hash" };
const loggedIn: Requester = { kind: "user", userId: "user-1", ipHash: "ip-hash" };
const OPENING = "Hi! Let's talk about your family. Do you have any brothers or sisters?";

function session(patch: Partial<PracticeSession> = {}): PracticeSession {
  return {
    id: "3f0c6a5e-6b1f-4b47-9a51-2b7f4f2d9c11",
    userId: null,
    anonId: "anon-1",
    ipHash: "ip-hash",
    level: "beginner",
    topicId: "family",
    localDate: "2026-12-03",
    timezone: TZ,
    status: "active",
    userTurns: 0,
    rejectedCount: 0,
    promptVersion: "chat-v1",
    createdAt: new Date("2026-12-03T14:00:00Z"),
    completedAt: null,
    ...patch,
  };
}

function message(patch: Partial<Message> = {}): Message {
  return {
    id: "9d2b1c3a-1111-4c2d-8e3f-123456789abc",
    sessionId: session().id,
    role: "assistant",
    content: OPENING,
    turn: 0,
    createdAt: new Date("2026-12-03T14:00:01Z"),
    ...patch,
  };
}

const start = (requester: Requester = anon) =>
  startSession({ requester, level: "beginner", timezone: TZ, now: NOW, random: () => 0 });

beforeEach(() => {
  vi.mocked(consumeRateLimit).mockResolvedValue({ allowed: true, remaining: 4, resetAt: NOW });
  vi.mocked(repo.findSessionOnDate).mockResolvedValue(null);
  vi.mocked(repo.findLastSessionStart).mockResolvedValue(null);
  vi.mocked(repo.findRecentTopicIds).mockResolvedValue([]);
  vi.mocked(repo.findUserTimezone).mockResolvedValue(null);
  vi.mocked(repo.insertSession).mockImplementation(async (values) =>
    session({ topicId: values.topicId, localDate: values.localDate }),
  );
  vi.mocked(repo.insertMessage).mockResolvedValue(message());
  vi.mocked(repo.listMessages).mockResolvedValue([message()]);
  vi.mocked(generateReply).mockResolvedValue(OPENING);
  vi.spyOn(console, "warn").mockImplementation(() => {});
});

afterEach(() => {
  vi.clearAllMocks();
  vi.restoreAllMocks();
});

describe("startSession", () => {
  it("creates the session with the AI opening as turn 0", async () => {
    const result = await start();

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.session).toMatchObject({ status: "active", userTurns: 0, maxTurns: 5 });
    expect(result.data.messages).toEqual([expect.objectContaining({ content: OPENING, turn: 0 })]);
    expect(repo.insertSession).toHaveBeenCalledWith(
      expect.objectContaining({
        anonId: "anon-1",
        userId: null,
        ipHash: "ip-hash",
        localDate: "2026-12-03",
        timezone: TZ,
      }),
    );
    expect(repo.insertMessage).toHaveBeenCalledWith(
      expect.objectContaining({ role: "assistant", content: OPENING, turn: 0 }),
    );
  });

  it("uses the saved timezone of a logged-in user and avoids recent topics", async () => {
    vi.mocked(repo.findUserTimezone).mockResolvedValue("Asia/Tokyo");
    vi.mocked(repo.findRecentTopicIds).mockResolvedValue(["favorite-food"]);

    await start(loggedIn);

    expect(repo.updateUserPreferences).toHaveBeenCalledWith("user-1", {
      preferredLevel: "beginner",
    });
    const values = vi.mocked(repo.insertSession).mock.calls[0]?.[0];
    expect(values).toMatchObject({ userId: "user-1", anonId: null, timezone: "Asia/Tokyo" });
    expect(values?.localDate).toBe("2026-12-04");
    expect(values?.topicId).not.toBe("favorite-food");
  });

  it("saves the browser timezone for a logged-in user without one", async () => {
    await start(loggedIn);
    expect(repo.updateUserPreferences).toHaveBeenCalledWith("user-1", {
      preferredLevel: "beginner",
      timezone: TZ,
    });
  });

  it("refuses a second session on the same day", async () => {
    vi.mocked(repo.findSessionOnDate).mockResolvedValue({ id: "other" });
    vi.mocked(repo.findLastSessionStart).mockResolvedValue(new Date("2026-12-03T12:00:00Z"));

    const result = await start();

    expect(result).toEqual({
      ok: false,
      error: "already_started",
      // The 20h gap (until 08:00Z) ends after local midnight in São Paulo (03:00Z), so it wins.
      nextAvailableAt: new Date("2026-12-04T08:00:00Z"),
    });
    expect(repo.insertSession).not.toHaveBeenCalled();
  });

  it("refuses when the minimum gap since the last session has not passed", async () => {
    vi.mocked(repo.findLastSessionStart).mockResolvedValue(new Date("2026-12-02T23:00:00Z"));

    const result = await start();

    expect(result).toEqual({
      ok: false,
      error: "already_started",
      nextAvailableAt: new Date("2026-12-03T19:00:00Z"),
    });
  });

  it("stops at the rate limit before touching the database", async () => {
    vi.mocked(consumeRateLimit).mockResolvedValue({ allowed: false, remaining: 0, resetAt: NOW });

    const result = await start();

    expect(result).toMatchObject({ ok: false, error: "rate_limited" });
    expect(repo.findSessionOnDate).not.toHaveBeenCalled();
  });

  it("deletes the session when the AI is unavailable, so the day is not burned", async () => {
    vi.mocked(generateReply).mockRejectedValue(new AiUnavailableError("timeout"));

    const result = await start();

    expect(result).toEqual({ ok: false, error: "ai_unavailable" });
    expect(repo.deleteSession).toHaveBeenCalledWith(session().id);
    expect(repo.insertMessage).not.toHaveBeenCalled();
  });

  it("uses the fallback opening when the model output is rejected", async () => {
    vi.mocked(generateReply).mockResolvedValue("");

    await start();

    const content = vi.mocked(repo.insertMessage).mock.calls[0]?.[0].content;
    expect(content).toMatch(/^Hi! Today let's talk about/);
  });
});

describe("getTodayState", () => {
  const today = () => getTodayState({ requester: anon, now: NOW });

  it("returns none when the requester never had a session", async () => {
    vi.mocked(repo.findLatestOwnSession).mockResolvedValue(null);
    await expect(today()).resolves.toEqual({ state: "none", nextAvailableAt: null });
  });

  it("returns none with no wait when the last session is from a previous day", async () => {
    vi.mocked(repo.findLatestOwnSession).mockResolvedValue(
      session({
        localDate: "2026-12-01",
        status: "completed",
        createdAt: new Date("2026-12-01T12:00:00Z"),
      }),
    );
    await expect(today()).resolves.toEqual({ state: "none", nextAvailableAt: null });
  });

  it.each(["active", "evaluating", "completed", "evaluation_failed", "terminated"] as const)(
    "returns today's %s session with its messages",
    async (status) => {
      vi.mocked(repo.findLatestOwnSession).mockResolvedValue(session({ status }));

      const result = await today();

      expect(result.state).toBe(status);
      expect(result.session?.status).toBe(status);
      expect(result.messages).toHaveLength(1);
      expect(result.nextAvailableAt).toBe("2026-12-04T10:00:00.000Z");
      expect(repo.updateSession).not.toHaveBeenCalled();
    },
  );

  it("expires an active session from a previous day and stores the new status", async () => {
    vi.mocked(repo.findLatestOwnSession).mockResolvedValue(
      session({ localDate: "2026-12-02", createdAt: new Date("2026-12-02T12:00:00Z") }),
    );

    const result = await today();

    expect(result.state).toBe("expired");
    expect(result.session?.status).toBe("expired");
    expect(result.nextAvailableAt).toBeNull();
    expect(repo.updateSession).toHaveBeenCalledWith(session().id, { status: "expired" });
  });
});
