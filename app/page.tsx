// app/page.tsx
// Home page: a simple landing page with links to the protected areas.
//
// Next 16 "Cache Components": the page is split into
//   - a STATIC shell (header, links) that is pre-built and sent instantly, and
//   - a DYNAMIC part (<Greeting />) that reads the session cookie per request.
// Anything that reads the request (cookies, headers, auth()) must sit inside <Suspense>.
//
// Note: the links are shown to EVERYONE for now – clicking one you're not allowed
// to use gives the 403 page. Step 10 hides links you can't use (UX, not security).

import { Suspense } from "react";
import Link from "next/link";
import { requireUser } from "@/lib/authz/guards";
import { SignOutButton } from "@/components/auth-buttons";

const LINKS = [
  { href: "/dashboard", label: "Dashboard", needs: "dashboard:view" },
  { href: "/reports", label: "Reports", needs: "reports:view" },
  { href: "/admin/users", label: "Users", needs: "users:read" },
  { href: "/admin/roles", label: "Roles", needs: "roles:read" },
];

export default function HomePage() {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 space-y-6 p-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">RBAC System</h1>
        <Suspense fallback={null}>
          <Greeting />
        </Suspense>
      </div>

      <ul className="grid gap-3 sm:grid-cols-2">
        {LINKS.map((link) => (
          <li key={link.href}>
            <Link
              href={link.href}
              className="block rounded-xl border border-zinc-200 p-4 hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-900"
            >
              <span className="font-medium">{link.label}</span>
              <span className="mt-1 block font-mono text-xs text-zinc-500">needs {link.needs}</span>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}

async function Greeting() {
  // proxy.ts already bounced visitors WITHOUT a cookie; this catches fake/expired ones.
  const user = await requireUser();
  return (
    <div className="flex items-center gap-3 text-sm">
      <span className="text-zinc-500">Hi, {user.name ?? user.email}</span>
      <SignOutButton />
    </div>
  );
}
