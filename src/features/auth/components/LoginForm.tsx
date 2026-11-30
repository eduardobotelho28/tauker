"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";
import { signIn, type SessionUser } from "../auth-client";
import { signInSchema, toFieldErrors, type FieldErrors } from "../auth.schemas";
import styles from "./AuthForm.module.css";

type LoginFormProps = {
  onAuthenticated: (user: SessionUser) => void;
  onSwitchToSignUp: () => void;
};

export function LoginForm({ onAuthenticated, onSwitchToSignUp }: LoginFormProps) {
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = signInSchema.safeParse(Object.fromEntries(new FormData(event.currentTarget)));
    if (!parsed.success) {
      setFieldErrors(toFieldErrors(parsed.error));
      return;
    }

    setFieldErrors({});
    setFormError(null);
    setLoading(true);
    const result = await signIn(parsed.data);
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
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        autoFocus
        error={fieldErrors.email}
      />
      <TextField
        label="Senha"
        name="password"
        type="password"
        autoComplete="current-password"
        error={fieldErrors.password}
      />
      {formError && (
        <p className={styles.formError} role="alert">
          {formError}
        </p>
      )}
      <Button type="submit" loading={loading}>
        Entrar
      </Button>
      <p className={styles.switch}>
        Ainda não tem conta?{" "}
        <button type="button" className={styles.link} onClick={onSwitchToSignUp}>
          Criar conta
        </button>
      </p>
    </form>
  );
}
