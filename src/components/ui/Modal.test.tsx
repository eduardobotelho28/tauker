// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { Modal } from "./Modal";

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

function renderModal(open: boolean, onClose = vi.fn()) {
  const result = render(
    <Modal open={open} onClose={onClose} title="Entrar">
      <p>Conteúdo</p>
    </Modal>,
  );
  return { ...result, onClose };
}

describe("Modal", () => {
  it("opens and closes following the `open` prop", () => {
    const { rerender, onClose } = renderModal(false);
    expect(screen.queryByRole("dialog")).toBeNull();

    rerender(
      <Modal open onClose={onClose} title="Entrar">
        <p>Conteúdo</p>
      </Modal>,
    );
    expect(screen.getByRole("dialog", { name: "Entrar" })).toBeTruthy();

    rerender(
      <Modal open={false} onClose={onClose} title="Entrar">
        <p>Conteúdo</p>
      </Modal>,
    );
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("calls onClose from the close button", () => {
    const { onClose } = renderModal(true);
    fireEvent.click(screen.getByRole("button", { name: "Fechar" }));
    expect(onClose).toHaveBeenCalled();
  });

  it("calls onClose on a backdrop click but not on a content click", () => {
    const { onClose } = renderModal(true);
    fireEvent.click(screen.getByText("Conteúdo"));
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("dialog"));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("calls onClose when the browser closes the dialog (ESC)", () => {
    const { onClose } = renderModal(true);
    fireEvent(screen.getByRole("dialog"), new Event("close"));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
