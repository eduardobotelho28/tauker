// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { SegmentedControl } from "./SegmentedControl";

const options = [
  { value: "beginner", label: "Iniciante" },
  { value: "intermediate", label: "Intermediário" },
  { value: "advanced", label: "Avançado" },
] as const;

type Level = (typeof options)[number]["value"];

function Harness() {
  const [value, setValue] = useState<Level>("beginner");
  return (
    <SegmentedControl label="Dificuldade" options={options} value={value} onChange={setValue} />
  );
}

afterEach(cleanup);

function radio(name: string) {
  return screen.getByRole("radio", { name });
}

describe("SegmentedControl", () => {
  it("exposes a single tab stop on the selected option", () => {
    render(<Harness />);
    expect(radio("Iniciante").getAttribute("aria-checked")).toBe("true");
    expect(radio("Iniciante").tabIndex).toBe(0);
    expect(radio("Avançado").tabIndex).toBe(-1);
  });

  it("selects and focuses with arrow keys, wrapping around", () => {
    render(<Harness />);
    fireEvent.keyDown(radio("Iniciante"), { key: "ArrowRight" });
    expect(radio("Intermediário").getAttribute("aria-checked")).toBe("true");
    expect(document.activeElement).toBe(radio("Intermediário"));

    fireEvent.keyDown(radio("Intermediário"), { key: "ArrowLeft" });
    fireEvent.keyDown(radio("Iniciante"), { key: "ArrowLeft" });
    expect(radio("Avançado").getAttribute("aria-checked")).toBe("true");
  });

  it("supports Home and End", () => {
    render(<Harness />);
    fireEvent.keyDown(radio("Iniciante"), { key: "End" });
    expect(radio("Avançado").getAttribute("aria-checked")).toBe("true");
    fireEvent.keyDown(radio("Avançado"), { key: "Home" });
    expect(radio("Iniciante").getAttribute("aria-checked")).toBe("true");
  });

  it("selects on click", () => {
    render(<Harness />);
    fireEvent.click(radio("Avançado"));
    expect(radio("Avançado").getAttribute("aria-checked")).toBe("true");
  });
});
