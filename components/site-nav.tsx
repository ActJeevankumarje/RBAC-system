// components/site-nav.tsx
// The header shown on every page (it is placed in app/layout.tsx).
//
//   [RBAC System]  Dashboard  Reports  Users  Roles        Hi, Ana  [Sign out]
//
// Each link is wrapped in <Can>, so you only see the areas you're allowed to open.
// Logged out (e.g. on /login): just the title, no links, no user.

import { Suspense } from "react";
import Link from "next/link";
import { getCurrentUser } from "@/lib/authz/guards";
import { NAV_LINKS } from "@/lib/nav-links";
import { Can } from "@/components/can";
import { SignOutButton } from "@/components/auth-buttons";

export function SiteNav() {
  return (
    <header className="border-b border-zinc-200 dark:border-zinc-800">
      <nav className="mx-auto flex w-full max-w-4xl items-center gap-4 px-6 py-3 text-sm">
        {/* Static part: no request data, so Next can pre-build it and send it instantly. */}
        <Link href="/" className="font-semibold">
          RBAC System
        </Link>

        {/* Dynamic part: reads the session cookie, so it must sit inside <Suspense>. */}
        <Suspense fallback={null}>
          <NavForUser />
        </Suspense>
      </nav>
    </header>
  );
}

async function NavForUser() {
  // getCurrentUser (not requireUser): the nav must never redirect – it's also on /login.
  const user = await getCurrentUser();
  if (!user) return null;

  return (
    <>
      <ul className="flex flex-1 items-center gap-4">
        {NAV_LINKS.map((link) => (
          <Can key={link.href} permission={link.needs}>
            <li>
              <Link href={link.href} className="text-zinc-600 hover:text-black dark:text-zinc-400 dark:hover:text-white">
                {link.label}
              </Link>
            </li>
          </Can>
        ))}
      </ul>

      <span className="text-zinc-500">Hi, {user.name ?? user.email}</span>
      <SignOutButton />
    </>
  );
}
