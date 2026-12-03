import { sql } from "drizzle-orm";
import {
  check,
  date,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { DIFFICULTIES } from "@/features/session/difficulty";
import { user } from "./auth";

// Column names come from `casing: "snake_case"` (drizzle.config.ts and the db client).

export const practiceLevel = pgEnum("practice_level", DIFFICULTIES);

export const practiceSessionStatus = pgEnum("practice_session_status", [
  "active",
  "evaluating",
  "completed",
  "evaluation_failed",
  "expired",
  "terminated",
]);

export const messageRole = pgEnum("message_role", ["assistant", "user"]);

export const moderationReason = pgEnum("moderation_reason", [
  "too_short",
  "too_long",
  "repetition",
  "spam",
  "wrong_language",
  "gibberish",
  "injection",
  "abusive",
]);

export const practiceSessions = pgTable(
  "practice_sessions",
  {
    id: uuid().primaryKey().defaultRandom(),
    // Exactly one of userId / anonId is set: logged-in user or anonymous cookie.
    userId: text().references(() => user.id, { onDelete: "cascade" }),
    anonId: text(),
    ipHash: text().notNull(),
    level: practiceLevel().notNull(),
    topicId: text().notNull(),
    // The user's calendar day when the session started, in `timezone`.
    localDate: date({ mode: "string" }).notNull(),
    timezone: text().notNull(),
    status: practiceSessionStatus().notNull().default("active"),
    userTurns: integer().notNull().default(0),
    rejectedCount: integer().notNull().default(0),
    promptVersion: text().notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    completedAt: timestamp({ withTimezone: true }),
  },
  (table) => [
    check(
      "practice_sessions_owner_check",
      sql`(${table.userId} is null) <> (${table.anonId} is null)`,
    ),
    index("practice_sessions_user_date_idx").on(table.userId, table.localDate),
    index("practice_sessions_anon_date_idx").on(table.anonId, table.localDate),
    index("practice_sessions_ip_date_idx").on(table.ipHash, table.localDate),
  ],
);

export const messages = pgTable(
  "messages",
  {
    id: uuid().primaryKey().defaultRandom(),
    sessionId: uuid()
      .notNull()
      .references(() => practiceSessions.id, { onDelete: "cascade" }),
    role: messageRole().notNull(),
    content: text().notNull(),
    // User turn this message belongs to; the assistant's opening message is turn 0.
    turn: integer().notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("messages_session_idx").on(table.sessionId, table.createdAt)],
);

export const moderationEvents = pgTable(
  "moderation_events",
  {
    id: uuid().primaryKey().defaultRandom(),
    sessionId: uuid()
      .notNull()
      .references(() => practiceSessions.id, { onDelete: "cascade" }),
    reason: moderationReason().notNull(),
    // Truncated to MODERATION_EXCERPT_LENGTH by the caller; never the full message.
    contentExcerpt: text().notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("moderation_events_session_idx").on(table.sessionId)],
);

export type PracticeSession = typeof practiceSessions.$inferSelect;
export type NewPracticeSession = typeof practiceSessions.$inferInsert;
export type PracticeSessionStatus = (typeof practiceSessionStatus.enumValues)[number];
export type Message = typeof messages.$inferSelect;
export type NewMessage = typeof messages.$inferInsert;
export type MessageRole = (typeof messageRole.enumValues)[number];
export type ModerationEvent = typeof moderationEvents.$inferSelect;
export type NewModerationEvent = typeof moderationEvents.$inferInsert;
export type ModerationReason = (typeof moderationReason.enumValues)[number];
