// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import ErrorPage from "./error";

afterEach(cleanup);

describe("error page", () => {
  it("shows a friendly pt-BR message and retries", () => {
    const retry = vi.fn();
    render(<ErrorPage error={new Error("db exploded")} retry={retry} />);

    expect(screen.getByRole("heading", { name: "Algo deu errado" })).toBeTruthy();
    expect(screen.queryByText(/db exploded/)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Tentar de novo" }));
    expect(retry).toHaveBeenCalledOnce();
  });

  it("shows the digest of server errors so a report can be matched to the logs", () => {
    const error = Object.assign(new Error("An error occurred"), { digest: "123456" });
    render(<ErrorPage error={error} retry={() => {}} />);
    expect(screen.getByText("Código do erro: 123456")).toBeTruthy();
  });

  it("handles values that are not errors", () => {
    render(<ErrorPage error="boom" retry={() => {}} />);
    expect(screen.queryByText(/Código do erro/)).toBeNull();
  });
});
