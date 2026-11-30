"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";
import { MAX_NAME_LENGTH, MAX_PASSWORD_LENGTH } from "@/config/limits";
import { signUp, type SessionUser } from "../auth-client";
import { signUpSchema, toFieldErrors, type FieldErrors } from "../auth.schemas";
import styles from "./AuthForm.module.css";

type SignUpFormProps = {
  onAuthenticated: (user: SessionUser) => void;
  onSwitchToSignIn: () => void;
};

// Saved on sign-up so "today" can be computed in the user's timezone on the server.
function browserTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    return "UTC";
  }
}

export function SignUpForm({ onAuthenticated, onSwitchToSignIn }: SignUpFormProps) {
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = signUpSchema.safeParse(Object.fromEntries(new FormData(event.currentTarget)));
    if (!parsed.success) {
      setFieldErrors(toFieldErrors(parsed.error));
      return;
    }

    setFieldErrors({});
    setFormError(null);
    setLoading(true);
    const { name, email, password } = parsed.data;
    const result = await signUp({ name, email, password, timezone: browserTimezone() });
    setLoading(false);

    if (!result.ok) {
      setFormError(result.message);
      return;
    }
    onAuthenticated(result.user);
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <TextField
        label="Nome"
        name="name"
        autoComplete="name"
        maxLength={MAX_NAME_LENGTH}
        autoFocus
        error={fieldErrors.name}
      />
      <TextField
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        error={fieldErrors.email}
      />
      <TextField
        label="Senha"
        name="password"
        type="password"
        autoComplete="new-password"
        maxLength={MAX_PASSWORD_LENGTH}
        error={fieldErrors.password}
      />
      <TextField
        label="Confirmar senha"
        name="confirmPassword"
        type="password"
        autoComplete="new-password"
        maxLength={MAX_PASSWORD_LENGTH}
        error={fieldErrors.confirmPassword}
      />
      {formError && (
        <p className={styles.formError} role="alert">
          {formError}
        </p>
      )}
      <Button type="submit" loading={loading}>
        Criar conta
      </Button>
      <p className={styles.switch}>
        Já tem conta?{" "}
        <button type="button" className={styles.link} onClick={onSwitchToSignIn}>
          Entrar
        </button>
      </p>
    </form>
  );
}
