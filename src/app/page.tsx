import { Suspense } from "react";
import { getCurrentUser } from "@/features/auth/auth.server";
import { App } from "@/features/app/App";

// With cacheComponents, reading the session (request headers) must sit behind <Suspense>.
// The whole SPA depends on the user, so it streams in as one piece.
export default function Home() {
  return (
    <Suspense fallback={null}>
      <AppWithUser />
    </Suspense>
  );
}

async function AppWithUser() {
  const user = await getCurrentUser();
  // Only plain, serializable fields cross into the client component.
  const initialUser = user ? { id: user.id, name: user.name, email: user.email } : null;
  return <App initialUser={initialUser} />;
}
