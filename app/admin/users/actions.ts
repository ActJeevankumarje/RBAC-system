// app/admin/users/actions.ts
// SERVER ACTIONS for the Users admin screen.
//
// "use server" at the top = every exported function here runs ON THE SERVER, and the
// browser can call it (Next turns each one into a hidden POST endpoint).
//
// ⚠ That means ANYONE can call these with a hand-made POST, not just our buttons.
//   So each action checks permission itself – never trust "the button was hidden".
//   CSRF: Next.js compares the Origin header to the host for Server Actions automatically.

"use server";

import { requirePermission } from "@/lib/authz/guards";
import { BadRequestError } from "@/lib/authz/errors";
import { assignRole, removeRole } from "@/lib/dal/user-roles";
import { runAction, readField, type ActionState } from "@/lib/actions/run-action";

// Signature required by useActionState: (previous state, form data) -> new state.
// We don't need the previous state, so it's named `_prev` (the _ means "unused").
export async function assignRoleAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  return runAction(async () => {
    await requirePermission("users:manage"); // front door (the DAL checks again: the vault)

    const userId = readField(formData, "userId");
    const role = readField(formData, "role");
    if (!userId || !role) throw new BadRequestError("Pick a role first");

    // Same function the API uses -> same rules, same audit trail (assignedById).
    const { assigned } = await assignRole(userId, role);
    return assigned ? `Added "${role}"` : `Already had "${role}"`;
  });
}

export async function removeRoleAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  return runAction(async () => {
    await requirePermission("users:manage");

    const userId = readField(formData, "userId");
    const role = readField(formData, "role");
    if (!userId || !role) throw new BadRequestError("Missing user or role");

    // Includes the lock-out rule: removing the last admin returns "Not allowed: …".
    const { removed } = await removeRole(userId, role);
    return removed ? `Removed "${role}"` : `Didn't have "${role}"`;
  });
}
