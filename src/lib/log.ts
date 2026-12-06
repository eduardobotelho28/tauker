import "server-only";

// Only flat, primitive fields: makes it hard to log a message, a prompt or a whole request
// by accident. Never pass message content, emails or raw IPs.
type Fields = Record<string, string | number | boolean | null>;

type Level = "warn" | "error";

function write(level: Level, event: string, fields: Fields): void {
  const output = level === "error" ? console.error : console.warn;
  if (process.env.NODE_ENV === "production") {
    // One JSON object per line, easy to filter in the host's log viewer.
    output(JSON.stringify({ level, event, time: new Date().toISOString(), ...fields }));
    return;
  }
  output(`[${level}] ${event}`, fields);
}

/** Structured server logs for operational events (rejections, AI failures, limits). */
export const log = {
  warn: (event: string, fields: Fields = {}) => write("warn", event, fields),
  error: (event: string, fields: Fields = {}) => write("error", event, fields),
};
