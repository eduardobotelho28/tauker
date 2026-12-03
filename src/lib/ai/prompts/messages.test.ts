import { describe, expect, it } from "vitest";
import { buildOpeningInstruction } from "./chat";
import { buildChatMessages } from "./messages";

const session = { level: "beginner" as const, topic: "Your family" };
const opening = { role: "user", content: buildOpeningInstruction(session) };

describe("buildChatMessages", () => {
  it("returns only the opening instruction for an empty history", () => {
    expect(buildChatMessages({ session, history: [] })).toEqual([opening]);
  });

  it("keeps assistant text and wraps student text in a partial history", () => {
    const messages = buildChatMessages({
      session,
      history: [
        { role: "assistant", content: "Hi! Tell me about your family." },
        { role: "user", content: "I have <b>two</b> brothers." },
      ],
    });
    expect(messages).toEqual([
      opening,
      { role: "assistant", content: "Hi! Tell me about your family." },
      {
        role: "user",
        content: "<user_message>I have &lt;b&gt;two&lt;/b&gt; brothers.</user_message>",
      },
    ]);
  });

  it("preserves order and roles in a complete history", () => {
    const history = Array.from({ length: 5 }, (_, i) => [
      { role: "assistant" as const, content: `Question ${i}` },
      { role: "user" as const, content: `Answer ${i}` },
    ]).flat();
    const messages = buildChatMessages({ session, history });
    expect(messages).toHaveLength(11);
    expect(messages.map((m) => m.role)).toEqual([
      "user",
      ...Array.from({ length: 5 }, () => ["assistant", "user"]).flat(),
    ]);
    expect(messages[10]).toEqual({
      role: "user",
      content: "<user_message>Answer 4</user_message>",
    });
  });
});
