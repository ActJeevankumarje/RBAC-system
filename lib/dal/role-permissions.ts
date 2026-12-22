// lib/dal/role-permissions.ts
// DATA ACCESS LAYER for CHANGING roles: create a role, change which permissions a role has.
// Both need `roles:manage`. Changes apply on the very next request for every user with
// that role, because permissions are resolved fresh from the database each request (Step 6).

import "server-only";

import { db } from "@/lib/db";
import { Prisma } from "@/app/generated/prisma/client";
import { requirePermission } from "@/lib/authz/guards";
import { BadRequestError, ConflictError, NotFoundError } from "@/lib/authz/errors";
import { PERMISSIONS } from "@/lib/authz/permissions";
import { assertNotLockedOut } from "./lockout";

/**
 * Create a new (non-system) role with the given permissions. Needs `roles:manage`.
 * Name rules: lowercase letters, digits and dashes, 2–32 chars, starting with a letter
 * (e.g. "auditor", "support-agent") – predictable names, no look-alike tricks.
 */
export async function createRole(input: {
  name: string;
  description: string;
  permissionKeys: string[];
}): Promise<{ id: string; name: string }> {
  await requirePermission("roles:manage");

  const name = input.name.trim().toLowerCase();
  if (!/^[a-z][a-z0-9-]{1,31}$/.test(name)) {
    throw new BadRequestError("Role name: 2–32 characters, lowercase letters, digits or dashes, starting with a letter");
  }
  const description = input.description.trim().slice(0, 200) || null; // empty -> null

  try {
    return await db.$transaction(async (tx) => {
      const permissionIds = await toPermissionIds(tx, input.permissionKeys);
      return tx.role.create({
        data: {
          name,
          description,
          isSystem: false, // only the seed creates system roles
          // "Nested create": also insert one RolePermission row per permission, in the same query.
          permissions: { create: permissionIds.map((permissionId) => ({ permissionId })) },
        },
        select: { id: true, name: true },
      });
    });
  } catch (error) {
    // P2002 = "unique constraint failed": Role.name is @unique, so the name is taken.
    // Catching it (instead of checking first) is also safe when two admins click at the same time.
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw new ConflictError(`A role named "${name}" already exists`);
    }
    throw error;
  }
}

/**
 * Make the role have EXACTLY these permissions (adds missing ones, removes the rest).
 * Returns how many were added and removed.
 */
export async function setRolePermissions(
  roleId: string,
  permissionKeys: string[],
): Promise<{ added: number; removed: number }> {
  await requirePermission("roles:manage");

  // All-or-nothing, like removeRole: change first, check the lock-out rule, roll back if it fails.
  return db.$transaction(
    async (tx) => {
      const role = await tx.role.findUnique({ where: { id: roleId }, select: { id: true } });
      if (!role) throw new NotFoundError("Role not found");

      const wantedIds = await toPermissionIds(tx, permissionKeys);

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

/**
 * Shared by both functions above: check permission KEYS against our catalog and turn
 * them into database IDs ("users:read" -> "clx…").
 */
async function toPermissionIds(tx: Prisma.TransactionClient, permissionKeys: string[]): Promise<string[]> {
  // Only keys from our catalog are allowed. Object.hasOwn (not `key in PERMISSIONS`):
  // `"toString" in PERMISSIONS` is true, because `in` also looks at inherited properties.
  const unknown = permissionKeys.filter((key) => !Object.hasOwn(PERMISSIONS, key));
  if (unknown.length > 0) throw new BadRequestError(`Unknown permission: ${unknown.join(", ")}`);

  const wanted = new Set(permissionKeys); // a Set also removes duplicates
  const allPermissions = await tx.permission.findMany({ select: { id: true, key: true } });
  const ids = allPermissions.filter((p) => wanted.has(p.key)).map((p) => p.id);
  if (ids.length !== wanted.size) {
    // A key is in permissions.ts but not in the database yet.
    throw new BadRequestError("Permission missing in the database – run the seed again");
  }
  return ids;
}
