// lib/authz/guards.ts
// The functions pages, actions and APIs call to answer "may this user do X?".
// Golden rule: guards check PERMISSIONS, never role names.
//
//   getCurrentUser()        -> user | null                 (no redirect)
//   requireUser()           -> user, or redirect to /login
//   getMyPermissions()      -> { roles, permissions }      (empty when logged out)
//   hasPermission(p)        -> true | false                (conditional UI)
//   requirePermission(p)    -> user, or the 403 page       (protect pages/actions)

import { cache } from "react";
import { redirect, forbidden } from "next/navigation";
import { getSession } from "@/auth";
import { getUserAuthz, type UserAuthz } from "./resolve";
import type { Permission } from "./permissions";

export type CurrentUser = {
  id: string;
  name: string | null;
  email: string | null;
  image: string | null;
};

/**
 * Who is logged in? Returns null if nobody.
 * cache(): the session lookup happens once per request, however many guards call this.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const session = await getSession();
  const user = session?.user;
  if (!user?.id) return null;

  return {
    id: user.id,
    name: user.name ?? null,
    email: user.email ?? null,
    image: user.image ?? null,
  };
});

/** For pages that need a logged-in user. Not logged in -> sent to /login (execution stops). */
export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login"); // throws a special signal; nothing below runs
  return user;
}

/** The current user's roles and permissions. Logged out -> nothing (deny by default). */
export async function getMyPermissions(): Promise<UserAuthz> {
  const user = await getCurrentUser();
  if (!user) return { roles: [], permissions: new Set() };
  return getUserAuthz(user.id);
}

/** Yes/no check, e.g. to decide whether to SHOW a button. Never throws. */
export async function hasPermission(permission: Permission): Promise<boolean> {
  const { permissions } = await getMyPermissions();
  return permissions.has(permission);
}

/**
 * Protect a page or action. One line at the top:
 *     await requirePermission("reports:view");
 * Not logged in -> /login.  Logged in but lacking the permission -> 403 page (app/forbidden.tsx).
 */
export async function requirePermission(permission: Permission): Promise<CurrentUser> {
  const user = await requireUser();
  const { permissions } = await getUserAuthz(user.id);
  if (!permissions.has(permission)) forbidden(); // throws; renders app/forbidden.tsx
  return user;
}
