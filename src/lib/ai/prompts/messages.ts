import type { ModelMessage } from "ai";
import type { Message } from "@/lib/db/schema";
import { buildOpeningInstruction, wrapUserMessage } from "./chat";
import type { Level } from "./levels";

type BuildChatMessagesInput = {
  session: { level: Level; topic: string };
  /** Messages read from the database, oldest first. */
  history: Pick<Message, "role" | "content">[];
};

/**
 * Messages for the chat model. Starts with the opening instruction as a user message
 * (providers expect the conversation to start with the user), then the stored history:
 * assistant text as is, student text always wrapped.
 */
export function buildChatMessages({ session, history }: BuildChatMessagesInput): ModelMessage[] {
  const opening: ModelMessage = { role: "user", content: buildOpeningInstruction(session) };
  const rest = history.map((message): ModelMessage =>
    message.role === "user"
      ? { role: "user", content: wrapUserMessage(message.content) }
      : { role: "assistant", content: message.content },
  );
  return [opening, ...rest];
}
