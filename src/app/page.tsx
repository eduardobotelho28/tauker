import { headers } from "next/headers";
import { connection } from "next/server";
import { Suspense } from "react";
import { getCurrentUser } from "@/features/auth/auth.server";
import { App } from "@/features/app/App";
import { getTodayState } from "@/features/session/session.service";
import { getRequester } from "@/lib/identity/requester";
import Loading from "./loading";

// With cacheComponents, reading the session (request headers) must sit behind <Suspense>.
// The whole SPA depends on the user, so it streams in as one piece.
export default function Home() {
  return (
    <Suspense fallback={<Loading />}>
      <AppWithUser />
    </Suspense>
  );
}

async function AppWithUser() {
  // Mark the render as request-time before anything reads the clock, random ids, env or the
  // database (the build prerenders without env).
  await connection();
  const requestHeaders = await headers();
  const [user, { requester }] = await Promise.all([getCurrentUser(), getRequester(requestHeaders)]);
  // Same service as GET /api/sessions/today. A visitor without the anon cookie simply has no
  // session yet; the cookie is issued by the first API call.
  const initialToday = await getTodayState({ requester, now: new Date() });
  // Only plain, serializable fields cross into the client component.
  const initialUser = user ? { id: user.id, name: user.name, email: user.email } : null;
  return <App initialUser={initialUser} initialToday={initialToday} />;
}
