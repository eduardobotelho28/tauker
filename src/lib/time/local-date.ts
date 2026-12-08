// Calendar math in the user's timezone using only Intl. Dates are `YYYY-MM-DD` strings.

export function isValidTimezone(timezone: string): boolean {
  if (!timezone) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: timezone });
    return true;
  } catch {
    return false;
  }
}

type LocalParts = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
};

function getLocalParts(instant: Date, timezone: string): LocalParts {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  const parts: Record<string, number> = {};
  for (const part of formatter.formatToParts(instant)) {
    if (part.type !== "literal") parts[part.type] = Number(part.value);
  }
  return {
    year: parts.year ?? 0,
    month: parts.month ?? 0,
    day: parts.day ?? 0,
    hour: parts.hour ?? 0,
    minute: parts.minute ?? 0,
    second: parts.second ?? 0,
  };
}

/** Throws on an invalid timezone: callers validate (or default) before calling. */
export function getLocalDate(now: Date, timezone: string): string {
  const { year, month, day } = getLocalParts(now, timezone);
  return [
    String(year).padStart(4, "0"),
    String(month).padStart(2, "0"),
    String(day).padStart(2, "0"),
  ].join("-");
}

// How far the timezone's wall clock is ahead of UTC at `instant`, in ms.
function getOffsetMs(instant: Date, timezone: string): number {
  const p = getLocalParts(instant, timezone);
  const wallClockAsUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return wallClockAsUtc - Math.floor(instant.getTime() / 1000) * 1000;
}

/** The instant the next local day starts (used for the "next session in…" countdown). */
export function getNextLocalMidnight(now: Date, timezone: string): Date {
  const { year, month, day } = getLocalParts(now, timezone);
  const midnightAsUtc = Date.UTC(year, month - 1, day + 1);
  // Correct by the offset at the guess, then once more in case a DST change sits in between.
  let instant = midnightAsUtc - getOffsetMs(now, timezone);
  instant = midnightAsUtc - getOffsetMs(new Date(instant), timezone);
  return new Date(instant);
}

/** Shifts a `YYYY-MM-DD` date by whole days (pure calendar math, no timezone involved). */
export function addDays(date: string, days: number): string {
  const [year = 0, month = 1, day = 1] = date.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10);
}
