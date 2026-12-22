// app/admin/roles/actions.ts
// SERVER ACTIONS for the Roles admin screen: save which permissions a role has, create a role.
// Same rules as app/admin/users/actions.ts: callable by anyone with a POST,
// so it checks "roles:manage" itself.

"use server";

import { requirePermission } from "@/lib/authz/guards";
import { BadRequestError } from "@/lib/authz/errors";
import { createRole, setRolePermissions } from "@/lib/dal/role-permissions";
import { runAction, readField, type ActionState } from "@/lib/actions/run-action";

export async function saveRolePermissionsAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  return runAction(async () => {
    await requirePermission("roles:manage");

    const roleId = readField(formData, "roleId");
    if (!roleId) throw new BadRequestError("Missing role");

    // Ticked checkboxes all share name="permissions", so getAll() returns every ticked value.
    // Unticked boxes send nothing at all. Keep only strings (FormData may also contain files).
    const keys = formData.getAll("permissions").filter((v): v is string => typeof v === "string");

    // The DAL rejects unknown keys and refuses to remove the last "users:manage"/"roles:manage".
    const { added, removed } = await setRolePermissions(roleId, keys);
    return added + removed === 0 ? "No changes" : `Saved: +${added} / −${removed}`;
  });
}

export async function createRoleAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  return runAction(async () => {
    await requirePermission("roles:manage"); // front door (the DAL checks again)

    const keys = formData.getAll("permissions").filter((v): v is string => typeof v === "string");

    // The DAL validates the name, rejects unknown permissions and duplicate names (409).
    const role = await createRole({
      name: readField(formData, "name"),
      description: readField(formData, "description"),
      permissionKeys: keys,
    });
    return `Created role "${role.name}"`;
  });
}
