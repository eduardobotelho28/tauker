import { describe, expect, it } from "vitest";
import type { Topic } from "@/config/topics";
import {
  INTEREST_TOPIC_CHANCE,
  MAX_REJECTIONS,
  MAX_USER_TURNS,
  MIN_HOURS_BETWEEN_SESSIONS,
} from "@/config/limits";
import type { PracticeSessionStatus } from "@/lib/db/schema";
import {
  afterRejection,
  afterUserMessage,
  canSendMessage,
  canStartSession,
  computeStreak,
  getNextAvailableAt,
  pickTopic,
  resolveStatus,
} from "./session.rules";

const topics: Topic[] = [
  { id: "food", title: "Food", labelPt: "Comida", levels: ["beginner"] },
  { id: "pets", title: "Pets", labelPt: "Animais", levels: ["beginner", "intermediate"] },
  { id: "work", title: "Work", labelPt: "Trabalho", levels: ["intermediate"] },
  { id: "ethics", title: "Ethics", labelPt: "Ética", levels: ["advanced"] },
];

const first = () => 0;
const last = () => 0.999;

describe("pickTopic", () => {
  it("only picks topics of the requested level", () => {
    const ids = [0, 0.3, 0.6, 0.999].map(
      (value) =>
        pickTopic({ topics, level: "intermediate", excludeIds: [], random: () => value }).id,
    );
    expect(new Set(ids)).toEqual(new Set(["pets", "work"]));
  });

  it("excludes recent topics", () => {
    const picked = pickTopic({ topics, level: "beginner", excludeIds: ["food"], random: first });
    expect(picked.id).toBe("pets");
  });

  it("ignores the exclusion when every topic of the level is recent", () => {
    const picked = pickTopic({
      topics,
      level: "beginner",
      excludeIds: ["food", "pets"],
      random: last,
    });
    expect(picked.id).toBe("pets");
  });

  it("is deterministic for a fixed random", () => {
    const pick = () => pickTopic({ topics, level: "beginner", excludeIds: [], random: last });
    expect(pick().id).toBe("pets");
    expect(pick().id).toBe(pick().id);
  });

  describe("with interests", () => {
    const withInterests: Topic[] = [
      { id: "generic-a", title: "A", labelPt: "A", levels: ["beginner"] },
      { id: "generic-b", title: "B", labelPt: "B", levels: ["beginner"] },
      { id: "game-a", title: "G", labelPt: "G", levels: ["beginner"], interest: "games" },
      { id: "movie-a", title: "M", labelPt: "M", levels: ["beginner"], interest: "movies" },
    ];
    // First draw chooses the pool, second draw the topic inside it.
    const draws = (...values: number[]) => {
      let index = 0;
      return () => values[index++] ?? 0;
    };
    const pick = (
      random: () => number,
      interestIds: string[] = ["games"],
      excludeIds: string[] = [],
    ) =>
      pickTopic({ topics: withInterests, level: "beginner", excludeIds, interestIds, random }).id;

    it("picks a liked topic when the first draw is under the interest chance", () => {
      expect(pick(draws(INTEREST_TOPIC_CHANCE - 0.01, 0))).toBe("game-a");
    });

    it("picks a generic topic (never another interest) otherwise", () => {
      expect(pick(draws(INTEREST_TOPIC_CHANCE, 0))).toBe("generic-a");
      expect(pick(draws(0.99, 0.99))).toBe("generic-b");
    });

    it("falls back to the other pool when the chosen one is empty", () => {
      expect(pick(draws(0, 0), ["games"], ["game-a"])).toBe("generic-a");
      expect(pick(draws(0.99, 0), ["games"], ["generic-a", "generic-b"])).toBe("game-a");
    });

    it("draws from every topic of the level without interests", () => {
      const ids = [0, 0.3, 0.6, 0.99].map((value) => pick(() => value, []));
      expect(new Set(ids)).toEqual(new Set(["generic-a", "generic-b", "game-a", "movie-a"]));
    });
  });

  it("throws when no topic exists for the level", () => {
    expect(() =>
      pickTopic({ topics: topics.slice(0, 1), level: "advanced", excludeIds: [], random: first }),
    ).toThrow(/advanced/);
  });
});

const NOW = new Date("2026-12-03T15:00:00Z");
const hoursAgo = (hours: number) => new Date(NOW.getTime() - hours * 60 * 60 * 1000);

function session(overrides: Partial<SessionState> = {}): SessionState {
  return {
    status: "active",
    localDate: "2026-12-03",
    userTurns: 0,
    rejectedCount: 0,
    ...overrides,
  };
}

type SessionState = {
  status: PracticeSessionStatus;
  localDate: string;
  userTurns: number;
  rejectedCount: number;
};

describe("canStartSession", () => {
  it("allows a first-ever session", () => {
    expect(canStartSession({ todaySession: null, lastSessionStartedAt: null, now: NOW })).toEqual({
      allowed: true,
    });
  });

  it("blocks a second session on the same local day", () => {
    expect(
      canStartSession({ todaySession: { id: "s1" }, lastSessionStartedAt: hoursAgo(3), now: NOW }),
    ).toEqual({ allowed: false, reason: "already_today" });
  });

  it("blocks a new day that comes too soon after the last session (timezone hopping)", () => {
    const last = hoursAgo(MIN_HOURS_BETWEEN_SESSIONS - 1);
    expect(canStartSession({ todaySession: null, lastSessionStartedAt: last, now: NOW })).toEqual({
      allowed: false,
      reason: "too_soon",
      retryAt: hoursAgo(-1),
    });
  });

  it("allows a new day once the minimum gap has passed", () => {
    const last = hoursAgo(MIN_HOURS_BETWEEN_SESSIONS);
    expect(canStartSession({ todaySession: null, lastSessionStartedAt: last, now: NOW })).toEqual({
      allowed: true,
    });
  });
});

describe("resolveStatus", () => {
  it("keeps an active session of the same day", () => {
    expect(resolveStatus(session(), "2026-12-03")).toBe("active");
  });

  it("expires an active session once the local day turns", () => {
    expect(resolveStatus(session(), "2026-12-04")).toBe("expired");
  });

  it("does not touch finished sessions from previous days", () => {
    for (const status of ["completed", "terminated", "evaluating", "evaluation_failed"] as const) {
      expect(resolveStatus(session({ status }), "2026-12-04")).toBe(status);
    }
  });
});

describe("canSendMessage", () => {
  it("allows messages while active with turns left", () => {
    expect(canSendMessage(session({ userTurns: MAX_USER_TURNS - 1 }), "2026-12-03")).toEqual({
      allowed: true,
    });
  });

  it("refuses after the last turn", () => {
    expect(canSendMessage(session({ userTurns: MAX_USER_TURNS }), "2026-12-03")).toEqual({
      allowed: false,
      reason: "no_turns_left",
    });
  });

  it("refuses an expired session", () => {
    expect(canSendMessage(session(), "2026-12-04")).toEqual({ allowed: false, reason: "expired" });
  });

  it("refuses sessions that are not active", () => {
    for (const status of ["evaluating", "completed", "terminated"] as const) {
      expect(canSendMessage(session({ status }), "2026-12-03")).toEqual({
        allowed: false,
        reason: "not_active",
      });
    }
  });
});

describe("afterUserMessage", () => {
  it("counts a turn and stays active before the last one", () => {
    expect(afterUserMessage(session({ userTurns: 0 }))).toEqual({
      userTurns: 1,
      isFinalTurn: false,
      status: "active",
    });
  });

  it("moves to evaluation on the last turn", () => {
    expect(afterUserMessage(session({ userTurns: MAX_USER_TURNS - 1 }))).toEqual({
      userTurns: MAX_USER_TURNS,
      isFinalTurn: true,
      status: "evaluating",
    });
  });
});

describe("afterRejection", () => {
  it("counts the rejection and keeps the session active below the limit", () => {
    expect(afterRejection(session({ rejectedCount: MAX_REJECTIONS - 2 }))).toEqual({
      rejectedCount: MAX_REJECTIONS - 1,
      status: "active",
    });
  });

  it("terminates the session on the last allowed rejection", () => {
    expect(afterRejection(session({ rejectedCount: MAX_REJECTIONS - 1 }))).toEqual({
      rejectedCount: MAX_REJECTIONS,
      status: "terminated",
    });
  });
});

describe("getNextAvailableAt", () => {
  const now = new Date("2026-12-03T15:00:00Z");
  const timezone = "America/Sao_Paulo";

  it("is null when a session can start now", () => {
    expect(
      getNextAvailableAt({ todaySession: null, lastSessionStartedAt: null, now, timezone }),
    ).toBeNull();
  });

  it("is the next local midnight when the gap already ended by then", () => {
    expect(
      getNextAvailableAt({
        todaySession: { id: "s" },
        lastSessionStartedAt: new Date("2026-12-03T03:30:00Z"),
        now,
        timezone,
      }),
    ).toEqual(new Date("2026-12-04T03:00:00Z"));
  });

  it("is the end of the minimum gap when it comes after midnight", () => {
    expect(
      getNextAvailableAt({
        todaySession: { id: "s" },
        lastSessionStartedAt: new Date("2026-12-03T14:00:00Z"),
        now,
        timezone,
      }),
    ).toEqual(new Date("2026-12-04T10:00:00Z"));
  });

  it("is the retry time when the last session was too recent", () => {
    expect(
      getNextAvailableAt({
        todaySession: null,
        lastSessionStartedAt: new Date("2026-12-02T23:00:00Z"),
        now,
        timezone,
      }),
    ).toEqual(new Date("2026-12-03T19:00:00Z"));
  });
});

describe("computeStreak", () => {
  const today = "2026-12-08";

  it("is 0 without practice", () => {
    expect(computeStreak([], today)).toBe(0);
  });

  it("counts consecutive days ending today", () => {
    expect(computeStreak(["2026-12-08", "2026-12-07", "2026-12-06", "2026-12-04"], today)).toBe(3);
  });

  it("stays alive while today's session is still ahead", () => {
    expect(computeStreak(["2026-12-07", "2026-12-06"], today)).toBe(2);
  });

  it("resets after a missed day", () => {
    expect(computeStreak(["2026-12-06", "2026-12-05"], today)).toBe(0);
  });

  it("crosses month boundaries", () => {
    expect(computeStreak(["2026-12-01", "2026-11-30", "2026-11-29"], "2026-12-01")).toBe(3);
  });
});
