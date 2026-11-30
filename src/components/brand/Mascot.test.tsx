// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Mascot } from "./Mascot";

afterEach(cleanup);

describe("Mascot", () => {
  it("is decorative without a label", () => {
    const { container } = render(<Mascot />);
    expect(container.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
    expect(screen.queryByRole("img")).toBeNull();
  });

  it("exposes an accessible name and the animation state", () => {
    render(<Mascot label="Pensando" state="thinking" size={40} />);
    const svg = screen.getByRole("img", { name: "Pensando" });
    expect(svg.getAttribute("data-state")).toBe("thinking");
    expect(svg.getAttribute("width")).toBe("40");
    expect(svg.getAttribute("height")).toBe("50");
  });
});
