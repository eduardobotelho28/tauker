// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { ModalProvider, useModal } from "./ModalProvider";

// jsdom does not implement the modal dialog API; emulate the `open` attribute and close event.
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    this.removeAttribute("open");
    this.dispatchEvent(new Event("close"));
  };
});

afterEach(cleanup);

function Openers() {
  const { openModal } = useModal();
  return (
    <>
      <button onClick={() => openModal("login", { onAuthenticated: () => {} })}>Abrir login</button>
      <button onClick={() => openModal("history", {})}>Abrir histórico</button>
    </>
  );
}

function setup() {
  render(
    <ModalProvider>
      <Openers />
    </ModalProvider>,
  );
}

function clickFocused(name: string) {
  const button = screen.getByRole("button", { name });
  button.focus();
  fireEvent.click(button);
  return button;
}

describe("ModalProvider", () => {
  it("opens the requested modal", () => {
    setup();
    clickFocused("Abrir login");
    expect(screen.getByRole("dialog", { name: "Entrar" })).toBeTruthy();
  });

  it("keeps a single modal open, replacing the current one", () => {
    setup();
    clickFocused("Abrir login");
    fireEvent.click(screen.getByRole("button", { name: "Abrir histórico", hidden: true }));
    expect(screen.getAllByRole("dialog")).toHaveLength(1);
    expect(screen.getByRole("dialog", { name: "Histórico" })).toBeTruthy();
  });

  it("closes on ESC and returns focus to the opener", () => {
    setup();
    const opener = clickFocused("Abrir histórico");
    screen.getByRole("button", { name: "Fechar" }).focus();

    // ESC makes the browser close the dialog and fire `close`.
    fireEvent(screen.getByRole("dialog"), new Event("close"));

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(opener);
  });

  it("throws a clear error outside the provider", () => {
    expect(() => render(<Openers />)).toThrow(/ModalProvider/);
  });
});
