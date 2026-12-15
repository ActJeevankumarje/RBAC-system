// lib/dal/role-permissions.ts
// DATA ACCESS LAYER for CHANGING which permissions a role has. Needs `roles:manage`.
// Changes apply on the very next request for every user with that role, because
// permissions are resolved fresh from the database each request (Step 6).

import "server-only";

import { db } from "@/lib/db";
import { requirePermission } from "@/lib/authz/guards";
import { BadRequestError, NotFoundError } from "@/lib/authz/errors";
import { PERMISSIONS } from "@/lib/authz/permissions";
import { assertNotLockedOut } from "./lockout";

/**
 * Make the role have EXACTLY these permissions (adds missing ones, removes the rest).
 * Returns how many were added and removed.
 */
export async function setRolePermissions(
  roleId: string,
  permissionKeys: string[],
): Promise<{ added: number; removed: number }> {
  await requirePermission("roles:manage");

  // Only keys from our catalog are allowed. Object.hasOwn (not `key in PERMISSIONS`):
  // `"toString" in PERMISSIONS` is true, because `in` also looks at inherited properties.
  const unknown = permissionKeys.filter((key) => !Object.hasOwn(PERMISSIONS, key));
  if (unknown.length > 0) throw new BadRequestError(`Unknown permission: ${unknown.join(", ")}`);

  const wanted = new Set(permissionKeys); // a Set also removes duplicates

  // All-or-nothing, like removeRole: change first, check the lock-out rule, roll back if it fails.
  return db.$transaction(
    async (tx) => {
      const role = await tx.role.findUnique({ where: { id: roleId }, select: { id: true } });
      if (!role) throw new NotFoundError("Role not found");

      // Turn permission KEYS ("users:read") into database IDs.
      const allPermissions = await tx.permission.findMany({ select: { id: true, key: true } });
      const wantedIds = allPermissions.filter((p) => wanted.has(p.key)).map((p) => p.id);
      if (wantedIds.length !== wanted.size) {
        // A key is in permissions.ts but not in the database yet.
        throw new BadRequestError("Permission missing in the database – run the seed again");
      }

      // 1. Remove every link to a permission that is NOT wanted.
      const removed = await tx.rolePermission.deleteMany({
        where: { roleId, permissionId: { notIn: wantedIds } },
      });
      // 2. Add the wanted ones; skipDuplicates ignores the ones the role already has.
      const added = await tx.rolePermission.createMany({
        data: wantedIds.map((permissionId) => ({ roleId, permissionId })),
        skipDuplicates: true,
      });

      // 3. E.g. unticking "users:manage" on the only admin role -> 409, everything rolled back.
      await assertNotLockedOut(tx);

      return { added: added.count, removed: removed.count };
    },
    { isolationLevel: "Serializable" },
  );
}
