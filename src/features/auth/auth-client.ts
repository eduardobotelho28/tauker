import { createAuthClient } from "better-auth/react";
import { inferAdditionalFields } from "better-auth/client/plugins";
import type { Auth } from "./auth";
import { authErrorMessage } from "./auth-errors";

const authClient = createAuthClient({
  plugins: [inferAdditionalFields<Auth>()],
});

// The slice of the user the UI needs; also what page.tsx passes down from the server.
export type SessionUser = { id: string; name: string; email: string };

export type AuthResult = { ok: true; user: SessionUser } | { ok: false; message: string };

function toSessionUser(user: SessionUser): SessionUser {
  return { id: user.id, name: user.name, email: user.email };
}

export async function signUp(input: {
  name: string;
  email: string;
  password: string;
  timezone: string;
}): Promise<AuthResult> {
  const { data, error } = await authClient.signUp.email(input);
  if (error) return { ok: false, message: authErrorMessage(error) };
  return { ok: true, user: toSessionUser(data.user) };
}

export async function signIn(input: { email: string; password: string }): Promise<AuthResult> {
  const { data, error } = await authClient.signIn.email(input);
  if (error) return { ok: false, message: authErrorMessage(error) };
  return { ok: true, user: toSessionUser(data.user) };
}

export async function signOut(): Promise<{ ok: true } | { ok: false; message: string }> {
  const { error } = await authClient.signOut();
  if (error) return { ok: false, message: authErrorMessage(error) };
  return { ok: true };
}
