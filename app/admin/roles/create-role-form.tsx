// app/admin/roles/create-role-form.tsx
// "Create role" form: name, description, a checkbox per permission.
// Client component because of useActionState (message + pending), like the other admin forms.

"use client";

import { startTransition, useActionState, useEffect, useRef, type FormEvent } from "react";
import { createRoleAction } from "./actions";

type Props = {
  catalog: { key: string; description: string }[]; // every permission that exists
};

export function CreateRoleForm({ catalog }: Props) {
  const [state, action, pending] = useActionState(createRoleAction, null);
  const formRef = useRef<HTMLFormElement>(null); // a handle on the real <form> element

  // React 19 clears a form after its `action` finishes – even after an ERROR, which would
  // wipe what you typed when e.g. the name is taken. So we submit through onSubmit instead
  // (no automatic clearing) and clear it ourselves only when the role was created.
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); // stop the browser's normal submit; we send it ourselves
    const formData = new FormData(event.currentTarget);
    startTransition(() => action(formData)); // actions must run inside a "transition"
  }

  useEffect(() => {
    if (state?.ok) formRef.current?.reset(); // success -> empty the form for the next role
  }, [state]);

  return (
    // action={action} stays as the fallback before JavaScript has loaded (plain form POST).
    <form ref={formRef} action={action} onSubmit={handleSubmit} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="space-y-1 text-sm">
          <span className="text-zinc-500">Name</span>
          <input
            name="name"
            required
            placeholder="e.g. auditor"
            pattern="[a-z][a-z0-9\-]{1,31}" // quick hint in the browser; the server checks for real
            title="2–32 characters: lowercase letters, digits or dashes, starting with a letter"
            className="w-full rounded-md border border-zinc-300 bg-white px-2 py-1.5 dark:border-zinc-700 dark:bg-zinc-900"
          />
        </label>
        <label className="space-y-1 text-sm">
          <span className="text-zinc-500">Description (optional)</span>
          <input
            name="description"
            maxLength={200}
            placeholder="What is this role for?"
            className="w-full rounded-md border border-zinc-300 bg-white px-2 py-1.5 dark:border-zinc-700 dark:bg-zinc-900"
          />
        </label>
      </div>

      <fieldset className="grid gap-1.5 sm:grid-cols-2">
        <legend className="mb-1 text-sm text-zinc-500">Permissions</legend>
        {catalog.map((p) => (
          <label key={p.key} className="flex items-start gap-2 text-sm">
            <input type="checkbox" name="permissions" value={p.key} className="mt-0.5" />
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
          {pending ? "Creating…" : "Create role"}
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
