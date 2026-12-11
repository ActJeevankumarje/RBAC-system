// app/forbidden.tsx
// Shown whenever forbidden() is called (e.g. by requirePermission) – the "403" page.
// The user IS logged in (authentication OK) but lacks a permission (authorization failed).

import Link from "next/link";

export default function Forbidden() {
  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <div className="max-w-sm space-y-3 text-center">
        <p className="font-mono text-sm text-zinc-500">403 · Forbidden</p>
        <h1 className="text-2xl font-semibold">You don&apos;t have access to this page</h1>
        <p className="text-sm text-zinc-500">
          You&apos;re signed in, but none of your roles include the permission this page requires.
          Ask an administrator if you think you should have access.
        </p>
        <Link href="/" className="inline-block underline">
          Back to home
        </Link>
      </div>
    </main>
  );
}
