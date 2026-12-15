import { pgEnum, pgTable, primaryKey, text, timestamp } from "drizzle-orm/pg-core";
import { INTEREST_IDS } from "@/config/interests";
import { user } from "./auth";

export const interestId = pgEnum("interest_id", INTEREST_IDS);

/** Interests a user saved; they make matching topics come up more often. */
export const userInterests = pgTable(
  "user_interests",
  {
    userId: text()
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    interestId: interestId().notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.interestId] })],
);
