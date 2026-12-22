// app/admin/roles/page.tsx
// Roles and their permissions.
//   - "roles:read"   -> can see them.
//   - "roles:manage" -> also gets checkboxes + Save per role, and a "Create role" form.
// Saving calls a Server Action (./actions.ts), which checks "roles:manage" AGAIN on the server.

import { Suspense } from "react";
import Link from "next/link";
import { requirePermission } from "@/lib/authz/guards";
import { PERMISSIONS, ALL_PERMISSIONS } from "@/lib/authz/permissions";
import { listRoles } from "@/lib/dal/roles";
import { Can } from "@/components/can";
import { RolePermissionsForm } from "./role-permissions-form";
import { CreateRoleForm } from "./create-role-form";

// The full catalog, as plain data a client component can receive as a prop.
const CATALOG = ALL_PERMISSIONS.map((key) => ({ key, description: PERMISSIONS[key] }));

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
    <>
      {/* Only for "roles:manage" (admins). Golden rule: we check the PERMISSION, not "is admin". */}
      <Can permission="roles:manage">
        <details className="rounded-xl border border-zinc-200 p-4 dark:border-zinc-800">
          <summary className="cursor-pointer font-medium">+ Create role</summary>
          <div className="mt-4">
            <CreateRoleForm catalog={CATALOG} />
          </div>
        </details>
      </Can>

      <ul className="space-y-4">
        {roles.map((role) => (
          <li key={role.id} className="space-y-3 rounded-xl border border-zinc-200 p-4 dark:border-zinc-800">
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

            {/* Step 10's <Can>, now with a fallback: editors of roles get the form, readers get chips. */}
            <Can
              permission="roles:manage"
              fallback={
                <ul className="flex flex-wrap gap-1.5">
                  {role.permissions.map((p) => (
                    <li key={p} className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-xs dark:bg-zinc-800">
                      {p}
                    </li>
                  ))}
                </ul>
              }
            >
              <RolePermissionsForm roleId={role.id} catalog={CATALOG} current={role.permissions} />
            </Can>
          </li>
        ))}
      </ul>
    </>
  );
}
