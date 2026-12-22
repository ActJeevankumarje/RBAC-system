// app/dashboard/page.tsx
// Protected page: needs the "dashboard:view" permission (every role has it).
// Shows both halves of the system side by side:
//   "Who am I?"       -> AUTHENTICATION (from the session)
//   "What can I do?"  -> AUTHORIZATION  (roles & permissions resolved from the DB)

import { Suspense } from "react";
import Link from "next/link";
import { requirePermission, getMyPermissions } from "@/lib/authz/guards";
import { listMyLoginMethods } from "@/lib/dal/accounts";
import { LOGIN_PROVIDERS } from "@/lib/auth/providers";
import { SignInButton } from "@/components/auth-buttons";

export default function DashboardPage() {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 space-y-6 p-6">
      <Link href="/" className="text-sm text-zinc-500 hover:underline">
        ← Home
      </Link>
      <h1 className="text-2xl font-semibold">Dashboard</h1>

      <Suspense fallback={<p className="text-sm text-zinc-500">Checking access…</p>}>
        <DashboardContent />
      </Suspense>
    </main>
  );
}

async function DashboardContent() {
  // THE REAL CHECK. proxy.ts only saw "a cookie exists"; this verifies the session
  // in the DB (→ /login if not) and the permission (→ 403 page if missing).
  const user = await requirePermission("dashboard:view");

  // Same request → served from the cache() memory, no second DB query.
  const { roles, permissions } = await getMyPermissions();
  const linked = await listMyLoginMethods(); // e.g. ["google"]

  return (
    <>
      <section className="space-y-4 rounded-xl border border-zinc-200 p-6 dark:border-zinc-800">
        <h2 className="font-medium">Who am I? (authentication)</h2>
        <dl className="grid grid-cols-[8rem_1fr] gap-y-1 text-sm">
          <dt className="text-zinc-500">Name</dt>
          <dd>{user.name}</dd>
          <dt className="text-zinc-500">Email</dt>
          <dd>{user.email}</dd>
          <dt className="text-zinc-500">User ID (ours)</dt>
          <dd className="font-mono">{user.id}</dd>
        </dl>

        {/* One User, several Accounts. "Connect" starts a normal login with that provider;
            because you're already signed in, Auth.js attaches it to YOUR user. */}
        <div className="space-y-2 border-t border-zinc-200 pt-4 dark:border-zinc-800">
          <h3 className="text-sm text-zinc-500">Login methods</h3>
          <ul className="space-y-2">
            {LOGIN_PROVIDERS.map((p) => (
              <li key={p.id} className="flex items-center justify-between text-sm">
                <span>{p.name}</span>
                {linked.includes(p.id) ? (
                  <span className="text-green-600">✔ Connected</span>
                ) : (
                  <SignInButton provider={p.id} label={`Connect ${p.name}`} redirectTo="/dashboard" variant="secondary" />
                )}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="space-y-4 rounded-xl border border-zinc-200 p-6 dark:border-zinc-800">
        <h2 className="font-medium">What can I do? (authorization)</h2>
        <dl className="grid grid-cols-[8rem_1fr] gap-y-2 text-sm">
          <dt className="text-zinc-500">Roles</dt>
          <dd>{roles.length > 0 ? roles.join(", ") : <em className="text-zinc-500">none</em>}</dd>
          <dt className="text-zinc-500">Permissions</dt>
          <dd>
            {permissions.size > 0 ? (
              <ul className="flex flex-wrap gap-1.5">
                {[...permissions].sort().map((p) => (
                  <li
                    key={p}
                    className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-xs dark:bg-zinc-800"
                  >
                    {p}
                  </li>
                ))}
              </ul>
            ) : (
              <em className="text-zinc-500">none – every protected action is denied</em>
            )}
          </dd>
        </dl>
      </section>
    </>
  );
}
