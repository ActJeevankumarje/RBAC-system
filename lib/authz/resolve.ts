// lib/authz/resolve.ts
// PERMISSION RESOLUTION: walk  User -> UserRole -> Role -> RolePermission -> Permission
// and return what the user effectively has.
//
// Wrapped in React cache(): within ONE request, repeated calls with the same userId
// reuse the first answer (no duplicate queries). Each new request starts empty,
// so role changes are visible on the user's very next click.

import { cache } from "react";
import { db } from "@/lib/db";
import { PERMISSIONS, type Permission } from "./permissions";

export type UserAuthz = {
  roles: string[];               // e.g. ["viewer", "editor"] – for display only, never for checks
  permissions: Set<Permission>;  // e.g. Set { "dashboard:view", "reports:view" } – used for checks
};

/**
 * Is this string one of the permissions in our catalog?
 * `key is Permission` is a TYPE PREDICATE: when this returns true, TypeScript
 * treats `key` as a Permission (not just any string) from then on.
 */
function isKnownPermission(key: string): key is Permission {
  return Object.hasOwn(PERMISSIONS, key);
}

export const getUserAuthz = cache(async (userId: string): Promise<UserAuthz> => {
  // Two independent queries, run at the same time with Promise.all.
  const [userRoles, permissionRows] = await Promise.all([
    // The user's role names (for showing "Roles: admin").
    db.userRole.findMany({
      where: { userId },
      select: { role: { select: { name: true } } },
    }),

    // The user's permissions: "permissions that have SOME role link whose role
    // has SOME user link belonging to this user" – one SQL query with joins.
    db.permission.findMany({
      where: { roles: { some: { role: { users: { some: { userId } } } } } },
      select: { key: true },
    }),
  ]);

  return {
    roles: userRoles.map((ur) => ur.role.name).sort(),
    // DENY BY DEFAULT: keys in the DB that aren't in our catalog are ignored.
    permissions: new Set(permissionRows.map((p) => p.key).filter(isKnownPermission)),
  };
});
