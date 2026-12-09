// app/page.tsx
// Home page. For now it only shows AUTHENTICATION: who you are.
// (Roles & permissions appear in Steps 5–6.)
//
// Next 16 "Cache Components": the page is split into
//   - a STATIC shell (header) that is pre-built and sent instantly, and
//   - a DYNAMIC part (<CurrentUser />) that reads the session cookie per request.
// Anything that reads the request (cookies, headers, auth()) must sit inside <Suspense>,
// which shows the fallback until that part is ready.

import { Suspense } from "react";
import Link from "next/link";
import { getSession } from "@/auth";
import { SignOutButton } from "@/components/auth-buttons";

export default function HomePage() {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 space-y-6 p-6">
      <h1 className="text-2xl font-semibold">RBAC System</h1>

      <Suspense
        fallback={
          <p className="text-sm text-zinc-500">Loading your session…</p>
        }
      >
        <CurrentUser />
      </Suspense>
    </main>
  );
}

// Dynamic part: runs on every request.
async function CurrentUser() {
  // getSession() reads the session cookie -> finds the Session row -> loads the User.
  const session = await getSession();

  if (!session?.user) {
    return (
      <p>
        You are not signed in.{" "}
        <Link href="/login" className="underline">
          Go to login
        </Link>
      </p>
    );
  }

  const { user } = session;

  return (
    <section className="space-y-4 rounded-xl border border-zinc-200 p-6 dark:border-zinc-800">
      <div className="flex items-center justify-between">
        <h2 className="font-medium">Who am I? (authentication)</h2>
        <SignOutButton />
      </div>
      <dl className="grid grid-cols-[8rem_1fr] gap-y-1 text-sm">
        <dt className="text-zinc-500">Name</dt>
        <dd>{user.name}</dd>
        <dt className="text-zinc-500">Email</dt>
        <dd>{user.email}</dd>
        <dt className="text-zinc-500">User ID (ours)</dt>
        <dd className="font-mono">{user.id}</dd>
        <dt className="text-zinc-500">Session expires</dt>
        <dd>{new Date(session.expires).toLocaleString()}</dd>
      </dl>
    </section>
  );
}
