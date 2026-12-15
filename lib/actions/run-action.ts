// lib/actions/run-action.ts
// The Server-Action twin of lib/api/handler.ts (withApiErrors).
//
// An API answers with a status code (403, 409…). A Server Action answers a FORM, so instead
// we RETURN a small object the form can show:  { ok: false, message: "Not allowed: …" }.
// Next.js docs: model EXPECTED errors (validation, rule violations) as return values, not throws.

import "server-only";

import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { HttpError } from "@/lib/authz/errors";

/** What every admin action returns. null = "nothing submitted yet". */
export type ActionState = { ok: boolean; message: string } | null;

/**
 * Runs `work`. On success, refreshes the pages and returns its message.
 * On an HttpError (400/404/409…), returns the error's message instead of crashing.
 */
export async function runAction(work: () => Promise<string>): Promise<ActionState> {
  try {
    const message = await work();

    // Throw away cached page data for EVERY page under "/" (the whole app, incl. the nav
    // in the root layout). The page you're on re-renders with fresh data in the same
    // response, and other pages re-fetch when visited. Needed because a change can affect
    // what you're allowed to see anywhere (e.g. you just removed your own admin role).
    revalidatePath("/", "layout");

    return { ok: true, message };
  } catch (error) {
    // Let Next's own signals through: requirePermission() uses forbidden()/redirect(),
    // which work by throwing. Swallowing them would hide a 403 / login redirect.
    unstable_rethrow(error);

    if (error instanceof HttpError) return { ok: false, message: error.message };

    console.error("[action] Unexpected error:", error);
    return { ok: false, message: "Something went wrong. Please try again." };
  }
}

/** Reads a required text field from a form. FormData values can be strings OR files. */
export function readField(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}
