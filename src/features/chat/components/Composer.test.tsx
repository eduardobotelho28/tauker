// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MESSAGE_MAX_LENGTH } from "@/config/limits";
import { Composer } from "./Composer";

afterEach(cleanup);

function setup(value: string, sending = false) {
  const onSubmit = vi.fn();
  render(<Composer value={value} onChange={() => {}} onSubmit={onSubmit} sending={sending} />);
  return { onSubmit, textarea: screen.getByLabelText("Sua mensagem em inglês") };
}

const sendButton = () => screen.getByRole("button", { name: /enviar/i });

describe("Composer", () => {
  it("sends with Enter and with the button", () => {
    const { onSubmit, textarea } = setup("I like pizza.");
    fireEvent.keyDown(textarea, { key: "Enter" });
    fireEvent.click(sendButton());
    expect(onSubmit).toHaveBeenCalledTimes(2);
  });

  it("does not send with Shift+Enter (line break)", () => {
    const { onSubmit, textarea } = setup("I like pizza.");
    fireEvent.keyDown(textarea, { key: "Enter", shiftKey: true });
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it.each(["", "   ", "a"])("blocks an empty or too short message: %j", (value) => {
    const { onSubmit, textarea } = setup(value);
    expect(sendButton().hasAttribute("disabled")).toBe(true);
    fireEvent.keyDown(textarea, { key: "Enter" });
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("blocks a message over the limit and flags the counter", () => {
    const { onSubmit, textarea } = setup("a ".repeat(MESSAGE_MAX_LENGTH));
    expect(sendButton().hasAttribute("disabled")).toBe(true);
    fireEvent.keyDown(textarea, { key: "Enter" });
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText(`${MESSAGE_MAX_LENGTH * 2}/${MESSAGE_MAX_LENGTH}`)).toBeTruthy();
  });

  it("blocks sending while a message is in flight", () => {
    const { onSubmit, textarea } = setup("I like pizza.", true);
    expect(sendButton().hasAttribute("disabled")).toBe(true);
    expect(textarea.hasAttribute("readonly")).toBe(true);
    fireEvent.keyDown(textarea, { key: "Enter" });
    expect(onSubmit).not.toHaveBeenCalled();
  });
});
