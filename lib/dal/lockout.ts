// lib/dal/lockout.ts
// The "don't lock everyone out" safety rule, shared by every function that can take
// power away (removing a role from a user, removing a permission from a role).
//
// Some permissions are needed to FIX the permission system itself. If nobody had them,
// no one could ever repair role assignments again – except by editing the database by hand.

import "server-only";

import type { Prisma } from "@/app/generated/prisma/client";
import { ConflictError } from "@/lib/authz/errors";
import type { Permission } from "@/lib/authz/permissions";

/** Someone must always keep each of these. */
const MUST_KEEP: Permission[] = ["users:manage", "roles:manage"];

/**
 * Call INSIDE a transaction, AFTER making the change.
 * Throws ConflictError (409) if the change would leave nobody with a MUST_KEEP permission,
 * which makes the transaction roll the change back.
 */
export async function assertNotLockedOut(tx: Prisma.TransactionClient): Promise<void> {
  for (const key of MUST_KEEP) {
    // "How many users have at least one role that grants `key`?"
    const holders = await tx.user.count({
      where: { roles: { some: { role: { permissions: { some: { permission: { key } } } } } } },
    });
    if (holders === 0) {
      throw new ConflictError(`Not allowed: nobody would be left with "${key}"`);
    }
  }
}
