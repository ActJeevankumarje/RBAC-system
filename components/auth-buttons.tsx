// components/auth-buttons.tsx
// Login/logout buttons. Each is a tiny <form> whose action is a SERVER ACTION:
// the function marked "use server" runs on the server when the form is submitted.
// No client-side JavaScript needed, and Next.js checks the request's Origin
// header for Server Actions (built-in CSRF protection).

import { signIn, signOut } from "@/auth";

export function SignInWithGoogleButton({ redirectTo = "/" }: { redirectTo?: string }) {
  return (
    <form
      action={async () => {
        "use server";
        // Starts the OAuth flow: redirects the browser to Google.
        await signIn("google", { redirectTo });
      }}
    >
      <button
        type="submit"
        className="w-full rounded-md bg-black px-4 py-2 text-white hover:bg-zinc-800 dark:bg-white dark:text-black dark:hover:bg-zinc-200"
      >
        Sign in with Google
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
