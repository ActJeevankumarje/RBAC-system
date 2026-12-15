// lib/dal/user-roles.ts
// DATA ACCESS LAYER for CHANGING who has which role.
// Used by the API (Step 9) AND the admin screen's Server Actions (Step 11),
// so the rules below are enforced no matter which door the request came through.

import "server-only";

import { db } from "@/lib/db";
import { requirePermission } from "@/lib/authz/guards";
import { BadRequestError, NotFoundError } from "@/lib/authz/errors";
import { assertNotLockedOut } from "./lockout";

/**
 * Names of all roles, for the "add role" dropdown. Needs `users:manage`.
 * (Not listRoles(): that needs `roles:read`, and someone may manage users without it.)
 */
export async function listAssignableRoleNames(): Promise<string[]> {
  await requirePermission("users:manage");
  const roles = await db.role.findMany({ orderBy: { name: "asc" }, select: { name: true } });
  return roles.map((r) => r.name);
}

/**
 * Give a user a role. Needs `users:manage`.
 * Returns assigned: false if they already had it (not an error – the end state is what was asked for).
 */
export async function assignRole(userId: string, roleName: string): Promise<{ assigned: boolean }> {
  const actor = await requirePermission("users:manage"); // the admin making the change

  const [user, role] = await Promise.all([
    db.user.findUnique({ where: { id: userId }, select: { id: true } }),
    db.role.findUnique({ where: { name: roleName }, select: { id: true } }),
  ]);
  if (!user) throw new NotFoundError("User not found");
  if (!role) throw new BadRequestError(`Unknown role "${roleName}"`);

  const result = await db.userRole.createMany({
    data: [{ userId, roleId: role.id, assignedById: actor.id }], // AUDIT: who granted it
    skipDuplicates: true,
  });

  return { assigned: result.count === 1 };
}

/**
 * Take a role away from a user. Needs `users:manage`.
 * Safety rule: at least one person must still be able to manage users afterwards,
 * otherwise nobody could ever fix role assignments again (lock-out).
 */
export async function removeRole(userId: string, roleName: string): Promise<{ removed: boolean }> {
  await requirePermission("users:manage");

  const role = await db.role.findUnique({ where: { name: roleName }, select: { id: true } });
  if (!role) throw new BadRequestError(`Unknown role "${roleName}"`);

  // A TRANSACTION: everything inside succeeds together or is undone together.
  // We delete first, then check the rule; if the check throws, the delete is ROLLED BACK.
  // "Serializable" = the database makes concurrent transactions behave as if they ran
  // one after another, so two admins can't remove each other at the same moment.
  return db.$transaction(
    async (tx) => {
      const { count } = await tx.userRole.deleteMany({ where: { userId, roleId: role.id } });
      if (count === 0) return { removed: false }; // they didn't have it – nothing to do

      // Golden rule again: checks PERMISSIONS ("users:manage", "roles:manage"), not the role name "admin".
      // Throws 409 if nobody would be left with them -> the delete above is rolled back.
      await assertNotLockedOut(tx);

      return { removed: true };
    },
    { isolationLevel: "Serializable" },
  );
}
