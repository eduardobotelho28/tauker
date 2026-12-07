import { describe, expect, it } from "vitest";
import { resolveMigrationTarget } from "./production-url";

const direct = "postgresql://postgres:secret@db.abcdefgh.supabase.co:5432/postgres";

describe("resolveMigrationTarget", () => {
  it("accepts the Supabase direct connection and exposes only the host", () => {
    expect(resolveMigrationTarget(direct)).toEqual({
      ok: true,
      url: direct,
      host: "db.abcdefgh.supabase.co:5432",
    });
  });

  it.each([
    ["missing", undefined, /not set/],
    ["not a URL", "nope", /not a valid URL/],
    ["another protocol", "mysql://u:p@db.example.com:3306/x", /postgres/],
    ["localhost", "postgres://tauker:tauker@localhost:5432/tauker", /this machine/],
    ["127.0.0.1", "postgres://u:p@127.0.0.1:5432/db", /this machine/],
    ["the pooler port", "postgresql://u:p@db.abcdefgh.supabase.co:6543/postgres", /pooler/],
    [
      "the pooler host",
      "postgresql://postgres.abc:p@aws-0-sa-east-1.pooler.supabase.com:5432/postgres",
      /pooler/,
    ],
  ])("refuses %s", (_, value, error) => {
    const result = resolveMigrationTarget(value);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toMatch(error);
  });

  it("never puts the password in an error message", () => {
    const result = resolveMigrationTarget("postgres://u:secret@localhost:5432/db");
    if (result.ok) throw new Error("expected failure");
    expect(result.error).not.toContain("secret");
  });
});
