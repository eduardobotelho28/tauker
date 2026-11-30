import "server-only";
import { headers } from "next/headers";
import { getAuth, type Auth } from "./auth";

export type CurrentUser = Auth["$Infer"]["Session"]["user"];

export async function getCurrentUser(): Promise<CurrentUser | null> {
  const session = await getAuth().api.getSession({ headers: await headers() });
  return session?.user ?? null;
}
