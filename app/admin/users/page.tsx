// app/admin/users/page.tsx
// List of users and their roles.
//   - "users:read"   (editor, admin) -> can see the table.
//   - "users:manage" (admin)         -> also gets × buttons and an "add role" dropdown.
// The buttons call Server Actions (./actions.ts), which check "users:manage" AGAIN on the server.

import { Suspense } from "react";
import Link from "next/link";
import { requirePermission, hasPermission } from "@/lib/authz/guards";
import { listUsers } from "@/lib/dal/users";
import { listAssignableRoleNames } from "@/lib/dal/user-roles";
import { RemovableRole, AddRoleForm } from "./role-controls";

export default function AdminUsersPage() {
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 space-y-6 p-6">
      <Link href="/" className="text-sm text-zinc-500 hover:underline">
        ← Home
      </Link>
      <h1 className="text-2xl font-semibold">Users</h1>

      <Suspense fallback={<p className="text-sm text-zinc-500">Checking access…</p>}>
        <UsersTable />
      </Suspense>
    </main>
  );
}

async function UsersTable() {
  await requirePermission("users:read"); // front door
  const users = await listUsers(); // vault (checks again inside)

  // One yes/no for the whole table (instead of a <Can> in every row) because we also
  // need it to decide whether to load the role names: listAssignableRoleNames() needs
  // "users:manage" and would show the 403 page to an editor.
  const canManage = await hasPermission("users:manage");
  const allRoles = canManage ? await listAssignableRoleNames() : [];

  return (
    <>
      {!canManage && (
        <p className="text-sm text-zinc-500">Read-only: changing roles needs users:manage.</p>
      )}
      <table className="w-full text-left text-sm">
        <thead className="text-zinc-500">
          <tr>
            <th className="py-2">Name</th>
            <th className="py-2">Email</th>
            <th className="py-2">Roles</th>
            <th className="py-2">Joined</th>
          </tr>
        </thead>
        <tbody>
          {users.map((u) => (
            <tr key={u.id} className="border-t border-zinc-200 align-top dark:border-zinc-800">
              <td className="py-2">{u.name ?? "—"}</td>
              <td className="py-2">{u.email ?? "—"}</td>
              <td className="space-y-2 py-2">
                <div className="flex flex-wrap gap-1.5">
                  {u.roles.length === 0 && <em className="text-zinc-500">none</em>}
                  {u.roles.map((role) =>
                    canManage ? (
                      <RemovableRole key={role} userId={u.id} role={role} />
                    ) : (
                      <span key={role} className="rounded bg-zinc-100 px-1.5 py-0.5 text-xs dark:bg-zinc-800">
                        {role}
                      </span>
                    ),
                  )}
                </div>
                {canManage && (
                  <AddRoleForm userId={u.id} options={allRoles.filter((r) => !u.roles.includes(r))} />
                )}
              </td>
              <td className="py-2">{u.createdAt.toLocaleDateString()}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
