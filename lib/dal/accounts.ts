// lib/dal/accounts.ts
// DATA ACCESS LAYER for login methods (the Account table).
//
// No permission needed – but notice there is NO userId parameter. The function always
// uses the CURRENT user's id, so it can only ever show your own login methods.
// That's an OWNERSHIP check: "you may see this because it's yours", not because of a role.

import "server-only";

import { db } from "@/lib/db";
import { requireUser } from "@/lib/authz/guards";

/** Provider ids linked to the signed-in user, e.g. ["github", "google"]. */
export async function listMyLoginMethods(): Promise<string[]> {
  const user = await requireUser();

  const accounts = await db.account.findMany({
    where: { userId: user.id },
    // Only the provider name. The Account row also holds OAuth tokens – never select those.
    select: { provider: true },
  });

  return accounts.map((a) => a.provider).sort();
}
