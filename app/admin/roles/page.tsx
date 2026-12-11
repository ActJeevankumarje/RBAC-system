// app/admin/roles/page.tsx
// Read-only list of roles and their permissions. Needs "roles:read" (admin only).
// Step 11 adds editing of which permissions each role has.

import { Suspense } from "react";
import Link from "next/link";
import { requirePermission } from "@/lib/authz/guards";
import { listRoles } from "@/lib/dal/roles";

export default function AdminRolesPage() {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 space-y-6 p-6">
      <Link href="/" className="text-sm text-zinc-500 hover:underline">
        ← Home
      </Link>
      <h1 className="text-2xl font-semibold">Roles</h1>

      <Suspense fallback={<p className="text-sm text-zinc-500">Checking access…</p>}>
        <RolesList />
      </Suspense>
    </main>
  );
}

async function RolesList() {
  await requirePermission("roles:read"); // front door
  const roles = await listRoles(); // vault (checks again inside)

  return (
    <ul className="space-y-4">
      {roles.map((role) => (
        <li key={role.id} className="space-y-2 rounded-xl border border-zinc-200 p-4 dark:border-zinc-800">
          <div className="flex items-baseline justify-between">
            <h2 className="font-medium">
              {role.name}
              {role.isSystem && <span className="ml-2 text-xs text-zinc-500">(system)</span>}
            </h2>
            <span className="text-sm text-zinc-500">
              {role.userCount} {role.userCount === 1 ? "user" : "users"}
            </span>
          </div>
          {role.description && <p className="text-sm text-zinc-500">{role.description}</p>}
          <ul className="flex flex-wrap gap-1.5">
            {role.permissions.map((p) => (
              <li key={p} className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-xs dark:bg-zinc-800">
                {p}
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  );
}
