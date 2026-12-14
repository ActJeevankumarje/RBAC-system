// app/page.tsx
// Home page: one card per area of the app.
//   - Areas you CAN open  -> a normal, clickable card.
//   - Areas you CAN'T     -> a greyed-out "locked" card (the <Can> fallback), not a link.
// Hiding/locking is only for a nicer experience; each page still checks with requirePermission().
//
// Next 16 "Cache Components": the heading is static; the cards depend on who you are
// (they read the session), so they sit inside <Suspense>.

import { Suspense } from "react";
import Link from "next/link";
import { requireUser } from "@/lib/authz/guards";
import { NAV_LINKS } from "@/lib/nav-links";
import { Can } from "@/components/can";

export default function HomePage() {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 space-y-6 p-6">
      <h1 className="text-2xl font-semibold">RBAC System</h1>
      <Suspense fallback={<div className="h-40 animate-pulse rounded-xl bg-zinc-100 dark:bg-zinc-900" />}>
        <AreaCards />
      </Suspense>
    </main>
  );
}

async function AreaCards() {
  // proxy.ts already bounced visitors WITHOUT a cookie; this catches fake/expired ones.
  await requireUser();

  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {NAV_LINKS.map((link) => (
        <li key={link.href}>
          <Can
            permission={link.needs}
            fallback={
              <div className="cursor-not-allowed rounded-xl border border-dashed border-zinc-200 p-4 text-zinc-400 dark:border-zinc-800">
                <span className="font-medium">🔒 {link.label}</span>
                <span className="mt-1 block font-mono text-xs">needs {link.needs}</span>
              </div>
            }
          >
            <Link
              href={link.href}
              className="block rounded-xl border border-zinc-200 p-4 hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-900"
            >
              <span className="font-medium">{link.label}</span>
              <span className="mt-1 block font-mono text-xs text-zinc-500">needs {link.needs}</span>
            </Link>
          </Can>
        </li>
      ))}
    </ul>
  );
}
