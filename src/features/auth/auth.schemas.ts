import { z } from "zod";
import { MAX_NAME_LENGTH, MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH } from "@/config/limits";

// Client-side mirror of the server rules (Better Auth options use the same limits).
const email = z.string().trim().toLowerCase().pipe(z.email("Digite um email válido."));

const password = z
  .string()
  .min(MIN_PASSWORD_LENGTH, `A senha precisa ter pelo menos ${MIN_PASSWORD_LENGTH} caracteres.`)
  .max(MAX_PASSWORD_LENGTH, "A senha é longa demais.");

export const signInSchema = z.object({
  email,
  password: z.string().min(1, "Digite sua senha."),
});

export const signUpSchema = z
  .object({
    name: z.string().trim().min(1, "Digite seu nome.").max(MAX_NAME_LENGTH, "Nome longo demais."),
    email,
    password,
    confirmPassword: z.string(),
  })
  .refine((values) => values.password === values.confirmPassword, {
    message: "As senhas não conferem.",
    path: ["confirmPassword"],
  });

export type FieldErrors = Partial<Record<string, string>>;

// First message per field, ready to show under each input.
export function toFieldErrors(error: z.ZodError): FieldErrors {
  const errors: FieldErrors = {};
  for (const issue of error.issues) {
    const field = String(issue.path[0] ?? "");
    errors[field] ??= issue.message;
  }
  return errors;
}
