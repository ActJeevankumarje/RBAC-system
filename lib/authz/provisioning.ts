// lib/authz/provisioning.ts
// AUTHORIZATION side of "a new user just appeared": decide their starting access.
// Called once per person, from the Auth.js `createUser` event in auth.ts.
// This file knows nothing about Google/OAuth – it only receives a user id and email.

import { db } from "@/lib/db";

/** Role every new user gets. Must exist in the DB (created by prisma/seed.ts). */
export const DEFAULT_ROLE = "viewer";

/** Role given to bootstrap admins listed in ADMIN_EMAILS. */
export const BOOTSTRAP_ADMIN_ROLE = "admin";

/**
 * Reads ADMIN_EMAILS from .env, e.g. "a@gmail.com, B@Company.com"
 * and returns a normalized list: ["a@gmail.com", "b@company.com"].
 */
function getBootstrapAdminEmails(): string[] {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")                                   // "a, b" -> ["a", " b"]
    .map((email) => email.trim().toLowerCase())   // -> ["a", "b"]
    .filter((email) => email.length > 0);         // drop empties (e.g. trailing comma)
}

/**
 * Give a brand-new user their starting role.
 *   - email listed in ADMIN_EMAILS -> "admin"   (solves the "who makes the first admin?" problem)
 *   - everyone else                -> "viewer"  (least privilege by default)
 *
 * Trusting the email here is only safe because the signIn callback in auth.ts refuses
 * logins whose email the provider hasn't VERIFIED. Without that gate, anyone could add
 * an admin's address to their GitHub account and become admin on first login.
 */
export async function provisionNewUser(user: { id: string; email?: string | null }) {
  const email = user.email?.trim().toLowerCase();
  const roleName =
    email && getBootstrapAdminEmails().includes(email) ? BOOTSTRAP_ADMIN_ROLE : DEFAULT_ROLE;

  const role = await db.role.findUnique({ where: { name: roleName } });
  if (!role) {
    // Not thrown on purpose: the login itself should still succeed. The user simply has
    // no role, so every permission check denies them (deny by default = safe failure).
    console.error(
      `[provisioning] Role "${roleName}" not found – did you run "npx prisma db seed"? ` +
        `User ${user.id} was created without a role.`,
    );
    return;
  }

  // createMany + skipDuplicates = safe even if this ever runs twice for the same user.
  await db.userRole.createMany({
    data: [{ userId: user.id, roleId: role.id, assignedById: null }], // null = granted by the system
    skipDuplicates: true,
  });

  console.info(`[provisioning] New user ${user.id} received role "${roleName}".`);
}
