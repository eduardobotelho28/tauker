import { afterEach, describe, expect, it, vi } from "vitest";
import { HISTORY_SIZE } from "@/config/limits";
import { findEvaluationBySessionId } from "@/features/evaluation/evaluation.repository";
import * as sessionRepo from "@/features/session/session.repository";
import type { PracticeSession } from "@/lib/db/schema";
import type { Requester } from "@/lib/identity/requester";
import { listUserSessions } from "./history.repository";
import { getHistoryDetail, listHistory } from "./history.service";

vi.mock("./history.repository", () => ({ listUserSessions: vi.fn() }));
vi.mock("@/features/session/session.repository", () => ({
  findSessionById: vi.fn(),
  listMessages: vi.fn(),
}));
vi.mock("@/features/evaluation/evaluation.repository", () => ({
  findEvaluationBySessionId: vi.fn(),
}));

const NOW = new Date("2026-12-03T15:00:00Z");
const SESSION_ID = "3f0c6a5e-6b1f-4b47-9a51-2b7f4f2d9c11";
const alice: Requester = { kind: "user", userId: "alice", ipHash: "ip" };
const bob: Requester = { kind: "user", userId: "bob", ipHash: "ip" };
const anon: Requester = { kind: "anon", anonId: "anon-1", ipHash: "ip" };

function session(patch: Partial<PracticeSession> = {}): PracticeSession {
  return {
    id: SESSION_ID,
    userId: "alice",
    anonId: null,
    ipHash: "ip",
    level: "intermediate",
    topicId: "family",
    localDate: "2026-12-03",
    timezone: "America/Sao_Paulo",
    status: "completed",
    userTurns: 5,
    rejectedCount: 0,
    promptVersion: "chat-v2",
    createdAt: NOW,
    completedAt: NOW,
    ...patch,
  };
}

afterEach(() => vi.clearAllMocks());

describe("listHistory", () => {
  it("blocks anonymous visitors", async () => {
    await expect(listHistory({ requester: anon, now: NOW })).resolves.toEqual({
      ok: false,
      error: "unauthorized",
    });
    expect(listUserSessions).not.toHaveBeenCalled();
  });

  it("asks only for the user's own last HISTORY_SIZE sessions and keeps their order", async () => {
    vi.mocked(listUserSessions).mockResolvedValue([
      { session: session({ id: "00000000-0000-4000-8000-000000000002" }), overall: 7.4 },
      {
        session: session({ id: "00000000-0000-4000-8000-000000000001", status: "terminated" }),
        overall: null,
      },
    ]);

    const result = await listHistory({ requester: alice, now: NOW });

    expect(listUserSessions).toHaveBeenCalledWith("alice", HISTORY_SIZE);
    expect(HISTORY_SIZE).toBe(10);
    expect(result).toMatchObject({
      ok: true,
      data: {
        items: [
          { id: "00000000-0000-4000-8000-000000000002", status: "completed", overall: 7.4 },
          { id: "00000000-0000-4000-8000-000000000001", status: "terminated", overall: null },
        ],
      },
    });
  });

  it("shows an active session from a past day as expired", async () => {
    vi.mocked(listUserSessions).mockResolvedValue([
      { session: session({ status: "active", localDate: "2026-12-01" }), overall: null },
    ]);
    const result = await listHistory({ requester: alice, now: NOW });
    expect(result).toMatchObject({ ok: true, data: { items: [{ status: "expired" }] } });
  });
});

describe("getHistoryDetail", () => {
  it("blocks anonymous visitors", async () => {
    await expect(
      getHistoryDetail({ requester: anon, sessionId: SESSION_ID, now: NOW }),
    ).resolves.toEqual({ ok: false, error: "unauthorized" });
    expect(sessionRepo.findSessionById).not.toHaveBeenCalled();
  });

  it("returns not_found for another user's session", async () => {
    vi.mocked(sessionRepo.findSessionById).mockResolvedValue(session());
    await expect(
      getHistoryDetail({ requester: bob, sessionId: SESSION_ID, now: NOW }),
    ).resolves.toEqual({ ok: false, error: "not_found" });
    expect(sessionRepo.listMessages).not.toHaveBeenCalled();
  });

  it("returns not_found for an anonymous session, even with a matching id", async () => {
    vi.mocked(sessionRepo.findSessionById).mockResolvedValue(
      session({ userId: null, anonId: "anon-1" }),
    );
    await expect(
      getHistoryDetail({ requester: alice, sessionId: SESSION_ID, now: NOW }),
    ).resolves.toEqual({ ok: false, error: "not_found" });
  });

  it("returns the session with messages and a null evaluation when there is none", async () => {
    vi.mocked(sessionRepo.findSessionById).mockResolvedValue(session({ status: "terminated" }));
    vi.mocked(sessionRepo.listMessages).mockResolvedValue([
      {
        id: "m1",
        sessionId: SESSION_ID,
        role: "assistant",
        content: "Hi!",
        turn: 0,
        createdAt: NOW,
      },
    ]);
    vi.mocked(findEvaluationBySessionId).mockResolvedValue(null);

    const result = await getHistoryDetail({ requester: alice, sessionId: SESSION_ID, now: NOW });

    expect(result).toMatchObject({
      ok: true,
      data: {
        session: { id: SESSION_ID, status: "terminated" },
        messages: [{ content: "Hi!" }],
        evaluation: null,
      },
    });
  });
});
