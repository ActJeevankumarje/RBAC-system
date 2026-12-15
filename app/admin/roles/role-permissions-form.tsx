// app/admin/roles/role-permissions-form.tsx
// A checkbox per permission + a Save button, for ONE role.
// Client component because of useActionState (shows "Saved…" / the error, and pending).

"use client";

import { useActionState } from "react";
import { saveRolePermissionsAction } from "./actions";

type Props = {
  roleId: string;
  catalog: { key: string; description: string }[]; // every permission that exists
  current: string[]; // the ones this role has now
};

export function RolePermissionsForm({ roleId, catalog, current }: Props) {
  const [state, action, pending] = useActionState(saveRolePermissionsAction, null);

  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="roleId" value={roleId} />

      <fieldset className="grid gap-1.5 sm:grid-cols-2">
        {catalog.map((p) => (
          <label key={p.key} className="flex items-start gap-2 text-sm">
            <input
              type="checkbox"
              name="permissions"
              value={p.key}
              // defaultChecked = starting value; the browser tracks ticks after that.
              // React 19 resets a form after its action finishes, so the boxes snap back
              // to what the DATABASE says – after a rejected save too.
              defaultChecked={current.includes(p.key)}
              className="mt-0.5"
            />
            <span>
              <span className="font-mono text-xs">{p.key}</span>
              <span className="block text-xs text-zinc-500">{p.description}</span>
            </span>
          </label>
        ))}
      </fieldset>

      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="rounded-md bg-black px-3 py-1.5 text-sm text-white hover:bg-zinc-800 disabled:opacity-50 dark:bg-white dark:text-black dark:hover:bg-zinc-200"
        >
          {pending ? "Saving…" : "Save"}
        </button>
        {state && (
          <p role="status" className={`text-sm ${state.ok ? "text-green-600" : "text-red-600"}`}>
            {state.message}
          </p>
        )}
      </div>
    </form>
  );
}
