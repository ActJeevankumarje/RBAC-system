// components/auth-buttons.tsx
// Login/logout buttons. Each is a tiny <form> whose action is a SERVER ACTION:
// the function marked "use server" runs on the server when the form is submitted.
// No client-side JavaScript needed, and Next.js checks the request's Origin
// header for Server Actions (built-in CSRF protection).

import { signIn, signOut } from "@/auth";
import type { LoginProviderId } from "@/lib/auth/providers";

type SignInButtonProps = {
  provider: LoginProviderId; // "google" | "github"
  label: string; // button text
  redirectTo?: string; // where to land after login
  variant?: "primary" | "secondary";
};

/**
 * Starts the OAuth flow with one provider (redirects the browser to Google/GitHub).
 * Also used on the dashboard to CONNECT another login method: when you're already signed in,
 * Auth.js attaches the new Account to your current User instead of creating a new one.
 */
export function SignInButton({ provider, label, redirectTo = "/", variant = "primary" }: SignInButtonProps) {
  return (
    <form
      action={async () => {
        "use server";
        await signIn(provider, { redirectTo });
      }}
    >
      <button
        type="submit"
        className={
          variant === "primary"
            ? "w-full rounded-md bg-black px-4 py-2 text-white hover:bg-zinc-800 dark:bg-white dark:text-black dark:hover:bg-zinc-200"
            : "rounded-md border border-zinc-300 px-3 py-1.5 text-sm hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
        }
      >
        {label}
      </button>
    </form>
  );
}

export function SignOutButton() {
  return (
    <form
      action={async () => {
        "use server";
        // Deletes the Session row and the cookie, then goes to /login.
        await signOut({ redirectTo: "/login" });
      }}
    >
      <button
        type="submit"
        className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
      >
        Sign out
      </button>
    </form>
  );
}
