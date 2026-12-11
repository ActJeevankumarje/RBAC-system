// lib/dal/roles.ts
// DATA ACCESS LAYER for roles. Same rules as lib/dal/users.ts:
// server-only, permission check first, return a small DTO.

import "server-only";

import { db } from "@/lib/db";
import { requirePermission } from "@/lib/authz/guards";

export type RoleListItem = {
  id: string;
  name: string;
  description: string | null;
  isSystem: boolean;
  permissions: string[]; // permission keys, e.g. ["dashboard:view", "reports:view"]
  userCount: number; // how many users have this role
};

/** All roles with their permissions and how many users hold them. Needs `roles:read`. */
export async function listRoles(): Promise<RoleListItem[]> {
  await requirePermission("roles:read");

  const roles = await db.role.findMany({
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      description: true,
      isSystem: true,
      permissions: { select: { permission: { select: { key: true } } } },
      // _count asks the DB to COUNT related rows instead of loading them all.
      _count: { select: { users: true } },
    },
  });

  return roles.map((r) => ({
    id: r.id,
    name: r.name,
    description: r.description,
    isSystem: r.isSystem,
    permissions: r.permissions.map((rp) => rp.permission.key).sort(),
    userCount: r._count.users,
  }));
}
