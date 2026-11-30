import "server-only";
import { headers } from "next/headers";
import { getAuth, type Auth } from "./auth";

export type CurrentUser = Auth["$Infer"]["Session"]["user"];

export async function getCurrentUser(): Promise<CurrentUser | null> {
  // Read the request first: during prerender `headers()` suspends here, before getAuth()
  // touches env/DB (the build runs without real env).
  const requestHeaders = await headers();
  const session = await getAuth().api.getSession({ headers: requestHeaders });
  return session?.user ?? null;
}
