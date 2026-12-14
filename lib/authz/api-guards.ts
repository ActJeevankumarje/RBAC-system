// lib/authz/api-guards.ts
// Guards for API route handlers.
//
// Same decisions as lib/authz/guards.ts, different reaction:
//   page guards  → redirect to /login, or show the 403 page
//   API guards   → THROW UnauthorizedError (401) / ForbiddenError (403),
//                  which lib/api/handler.ts converts into a JSON response.

import { getCurrentUser, type CurrentUser } from "./guards";
import { getUserAuthz } from "./resolve";
import { UnauthorizedError, ForbiddenError } from "./errors";
import type { Permission } from "./permissions";

/** Logged-in user, or 401. */
export async function requireApiUser(): Promise<CurrentUser> {
  const user = await getCurrentUser(); // checks the session in the DB (fake cookies fail here)
  if (!user) throw new UnauthorizedError();
  return user;
}

/** Logged-in user WITH this permission, or 401 / 403. */
export async function requireApiPermission(permission: Permission): Promise<CurrentUser> {
  const user = await requireApiUser();
  const { permissions } = await getUserAuthz(user.id);
  if (!permissions.has(permission)) {
    throw new ForbiddenError(`Missing permission: ${permission}`);
  }
  return user;
}
