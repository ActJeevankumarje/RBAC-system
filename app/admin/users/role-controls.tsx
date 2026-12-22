// app/admin/users/role-controls.tsx
// The interactive bits of the Users table: a "×" button on each role chip, and an
// "add role" dropdown. They're CLIENT components ("use client") because they use
// useActionState – a React hook that remembers what the action returned
// (so we can show "Added" / "Not allowed: …") and whether it's still running (pending).
//
// They only CALL the Server Actions; all checks happen on the server.

"use client";

import { useActionState } from "react";
import { assignRoleAction, removeRoleAction } from "./actions";

/** A role chip with a small × button that removes the role. */
export function RemovableRole({ userId, role }: { userId: string; role: string }) {
  // state   = what the action last returned (null at first)
  // action  = a wrapped version of removeRoleAction to give to <form action>
  // pending = true while the request is in flight
  const [state, action, pending] = useActionState(removeRoleAction, null);

  return (
    <form action={action} className="inline-flex flex-col">
      {/* Hidden inputs: sent with the form, not shown. The server re-checks them anyway. */}
      <input type="hidden" name="userId" value={userId} />
      <input type="hidden" name="role" value={role} />
      <span className="inline-flex items-center gap-1 rounded bg-zinc-100 px-1.5 py-0.5 text-xs dark:bg-zinc-800">
        {role}
        <button
          type="submit"
          disabled={pending}
          aria-label={`Remove role ${role}`}
          className="text-zinc-400 hover:text-red-600 disabled:opacity-50"
        >
          ×
        </button>
      </span>
      <Feedback state={state} />
    </form>
  );
}

/** Dropdown + button to give the user another role. */
export function AddRoleForm({ userId, options }: { userId: string; options: string[] }) {
  const [state, action, pending] = useActionState(assignRoleAction, null);

  if (options.length === 0) return null; // already has every role

  return (
    <form action={action} className="space-y-1">
      <input type="hidden" name="userId" value={userId} />
      <div className="flex gap-1">
        <select
          name="role"
          defaultValue=""
          className="rounded border border-zinc-300 bg-white px-1 py-0.5 text-xs text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
        >
          <option value="" disabled>
            add role…
          </option>
          {options.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
        <button
          type="submit"
          disabled={pending}
          className="rounded border border-zinc-300 px-2 py-0.5 text-xs hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-700 dark:hover:bg-zinc-800"
        >
          {pending ? "…" : "Add"}
        </button>
      </div>
      <Feedback state={state} />
    </form>
  );
}

/** Shows only ERRORS. Successes speak for themselves: the table updates. */
function Feedback({ state }: { state: { ok: boolean; message: string } | null }) {
  if (!state || state.ok) return null;
  return (
    <p role="alert" className="mt-1 max-w-48 text-xs text-red-600">
      {state.message}
    </p>
  );
}
