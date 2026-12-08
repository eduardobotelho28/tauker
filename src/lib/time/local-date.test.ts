import { describe, expect, it } from "vitest";
import { addDays, getLocalDate, getNextLocalMidnight, isValidTimezone } from "./local-date";

const SAO_PAULO = "America/Sao_Paulo"; // UTC-3, no DST
const TOKYO = "Asia/Tokyo"; // UTC+9
const NEW_YORK = "America/New_York"; // has DST

describe("isValidTimezone", () => {
  it("accepts IANA names and UTC", () => {
    expect(isValidTimezone(SAO_PAULO)).toBe(true);
    expect(isValidTimezone(TOKYO)).toBe(true);
    expect(isValidTimezone("UTC")).toBe(true);
  });

  it("rejects unknown or empty names", () => {
    expect(isValidTimezone("Mars/Olympus")).toBe(false);
    expect(isValidTimezone("")).toBe(false);
  });
});

describe("getLocalDate", () => {
  const instant = new Date("2026-12-03T02:30:00Z");

  it("returns the calendar day in each timezone", () => {
    expect(getLocalDate(instant, "UTC")).toBe("2026-12-03");
    expect(getLocalDate(instant, SAO_PAULO)).toBe("2026-12-02");
    expect(getLocalDate(instant, TOKYO)).toBe("2026-12-03");
  });

  it("turns the day exactly at local midnight", () => {
    expect(getLocalDate(new Date("2026-12-03T02:59:59Z"), SAO_PAULO)).toBe("2026-12-02");
    expect(getLocalDate(new Date("2026-12-03T03:00:00Z"), SAO_PAULO)).toBe("2026-12-03");
    expect(getLocalDate(new Date("2026-12-03T14:59:59Z"), TOKYO)).toBe("2026-12-03");
    expect(getLocalDate(new Date("2026-12-03T15:00:00Z"), TOKYO)).toBe("2026-12-04");
  });

  it("crosses month and year boundaries", () => {
    expect(getLocalDate(new Date("2027-01-01T01:00:00Z"), SAO_PAULO)).toBe("2026-12-31");
    expect(getLocalDate(new Date("2026-12-31T16:00:00Z"), TOKYO)).toBe("2027-01-01");
  });

  it("throws on an invalid timezone", () => {
    expect(() => getLocalDate(instant, "Mars/Olympus")).toThrow();
  });
});

describe("getNextLocalMidnight", () => {
  it("returns the start of the next local day", () => {
    const now = new Date("2026-12-03T12:00:00Z");
    expect(getNextLocalMidnight(now, "UTC").toISOString()).toBe("2026-12-04T00:00:00.000Z");
    expect(getNextLocalMidnight(now, SAO_PAULO).toISOString()).toBe("2026-12-04T03:00:00.000Z");
    expect(getNextLocalMidnight(now, TOKYO).toISOString()).toBe("2026-12-03T15:00:00.000Z");
  });

  it("works right after midnight and at month end", () => {
    expect(getNextLocalMidnight(new Date("2026-12-03T03:00:00Z"), SAO_PAULO).toISOString()).toBe(
      "2026-12-04T03:00:00.000Z",
    );
    expect(getNextLocalMidnight(new Date("2026-12-31T20:00:00Z"), "UTC").toISOString()).toBe(
      "2027-01-01T00:00:00.000Z",
    );
  });

  it("handles a DST change between now and midnight", () => {
    // New York leaves DST at 2026-11-01 02:00 local; the next midnight is already in EST (UTC-5).
    const beforeChange = new Date("2026-10-31T23:00:00Z"); // 19:00 EDT on Oct 31
    expect(getNextLocalMidnight(beforeChange, NEW_YORK).toISOString()).toBe(
      "2026-11-01T04:00:00.000Z",
    );
    const dayOfChange = new Date("2026-11-01T15:00:00Z"); // 10:00 EST on Nov 1
    expect(getNextLocalMidnight(dayOfChange, NEW_YORK).toISOString()).toBe(
      "2026-11-02T05:00:00.000Z",
    );
  });
});

describe("addDays", () => {
  it("crosses month and year boundaries", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
    expect(addDays("2028-03-01", -1)).toBe("2028-02-29");
  });
});
