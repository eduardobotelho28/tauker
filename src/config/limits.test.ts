import { describe, expect, it } from "vitest";
import { MAX_USER_TURNS } from "@/config/limits";

// Placeholder test proving the setup and the `@/*` alias work; remove once real tests exist.
describe("limits", () => {
  it("resolves the @ alias", () => {
    expect(MAX_USER_TURNS).toBe(5);
  });
});
