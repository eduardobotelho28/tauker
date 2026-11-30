import { describe, expect, it } from "vitest";
import { authErrorMessage } from "./auth-errors";

describe("authErrorMessage", () => {
  it("maps known Better Auth codes to pt-BR", () => {
    expect(authErrorMessage({ code: "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL", status: 422 })).toBe(
      "Já existe uma conta com esse email.",
    );
    expect(authErrorMessage({ code: "INVALID_EMAIL_OR_PASSWORD", status: 401 })).toBe(
      "Email ou senha incorretos.",
    );
    expect(authErrorMessage({ code: "PASSWORD_TOO_SHORT", status: 400 })).toMatch(/8 caracteres/);
  });

  it("detects rate limiting by status", () => {
    expect(authErrorMessage({ status: 429 })).toMatch(/Muitas tentativas/);
  });

  it("falls back to a generic message", () => {
    expect(authErrorMessage({ code: "SOMETHING_NEW", status: 500 })).toMatch(/Tente de novo/);
    expect(authErrorMessage({})).toMatch(/Tente de novo/);
  });
});
