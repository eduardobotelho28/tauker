import { describe, expect, it } from "vitest";
import { signInSchema, signUpSchema, toFieldErrors } from "./auth.schemas";

const validSignUp = {
  name: "Ana",
  email: "Ana@Example.com ",
  password: "senha-segura",
  confirmPassword: "senha-segura",
};

function errorsOf(schema: typeof signUpSchema | typeof signInSchema, input: unknown) {
  const result = schema.safeParse(input);
  return result.success ? {} : toFieldErrors(result.error);
}

describe("signUpSchema", () => {
  it("accepts valid input and normalizes the email", () => {
    const result = signUpSchema.parse(validSignUp);
    expect(result.email).toBe("ana@example.com");
  });

  it("requires a name and a valid email", () => {
    const errors = errorsOf(signUpSchema, { ...validSignUp, name: "  ", email: "ana" });
    expect(errors.name).toBe("Digite seu nome.");
    expect(errors.email).toBe("Digite um email válido.");
  });

  it("enforces the server password length rules", () => {
    const short = errorsOf(signUpSchema, {
      ...validSignUp,
      password: "1234567",
      confirmPassword: "1234567",
    });
    expect(short.password).toMatch(/8 caracteres/);

    const long = "a".repeat(129);
    expect(
      errorsOf(signUpSchema, { ...validSignUp, password: long, confirmPassword: long }).password,
    ).toMatch(/longa demais/);
  });

  it("requires matching passwords", () => {
    const errors = errorsOf(signUpSchema, { ...validSignUp, confirmPassword: "outra-senha" });
    expect(errors.confirmPassword).toBe("As senhas não conferem.");
  });
});

describe("signInSchema", () => {
  it("requires email and password", () => {
    const errors = errorsOf(signInSchema, { email: "", password: "" });
    expect(errors.email).toBeDefined();
    expect(errors.password).toBe("Digite sua senha.");
  });

  it("does not apply sign-up length rules to the login password", () => {
    expect(signInSchema.safeParse({ email: "ana@example.com", password: "123" }).success).toBe(
      true,
    );
  });
});
