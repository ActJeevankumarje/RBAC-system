// app/admin/users/page.tsx
// Read-only list of users and their roles. Needs "users:read" (editor, admin).
// Step 11 adds buttons to assign/remove roles here.

import { Suspense } from "react";
import Link from "next/link";
import { requirePermission } from "@/lib/authz/guards";
import { listUsers } from "@/lib/dal/users";

export default function AdminUsersPage() {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 space-y-6 p-6">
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

  return (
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
          <tr key={u.id} className="border-t border-zinc-200 dark:border-zinc-800">
            <td className="py-2">{u.name ?? "—"}</td>
            <td className="py-2">{u.email ?? "—"}</td>
            <td className="py-2">
              {u.roles.length > 0 ? u.roles.join(", ") : <em className="text-zinc-500">none</em>}
            </td>
            <td className="py-2">{u.createdAt.toLocaleDateString()}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
