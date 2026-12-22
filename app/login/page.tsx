// app/login/page.tsx
// Public login page (the only page proxy.ts lets through without a cookie).
// Static card shell + a dynamic part (inside <Suspense>) that reads the session
// and the query params (?error=, ?callbackUrl=) – see app/page.tsx for why.

import { Suspense } from "react";
import { redirect } from "next/navigation";
import Link from "next/link";
import { getSession } from "@/auth";
import { SignInButton } from "@/components/auth-buttons";
import { LOGIN_PROVIDERS } from "@/lib/auth/providers";
import { safeRedirectPath } from "@/lib/security/safe-redirect";

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <div className="w-full max-w-sm space-y-6 rounded-xl border border-zinc-200 p-8 dark:border-zinc-800">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold">RBAC System</h1>
          <p className="text-sm text-zinc-500">Sign in to continue. We never see your password.</p>
        </div>

        {/* The button needs ?callbackUrl, which is request data → it lives inside Suspense. */}
        <Suspense fallback={<div className="h-10 rounded-md bg-zinc-100 dark:bg-zinc-900" />}>
          <LoginForm searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

async function LoginForm({ searchParams }: { searchParams: PageProps<"/login">["searchParams"] }) {
  const { error, callbackUrl } = await searchParams;

  // Where to go after login. NEVER trust it blindly – it comes from the URL,
  // so anyone can put anything there (see lib/security/safe-redirect.ts).
  const redirectTo = safeRedirectPath(callbackUrl);

  const session = await getSession();
  if (session) {
    // Already logged in? Go straight to where you were heading...
    if (!error) redirect(redirectTo);
    // ...unless an error brought you here: e.g. "Connect GitHub" on the dashboard failed.
    // Show why, instead of silently bouncing back.
    return (
      <div className="space-y-4">
        <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
          {errorMessage(error)}
        </p>
        <Link href="/dashboard" className="block text-center text-sm text-zinc-500 hover:underline">
          ← Back to dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Auth.js (and our signIn callback) send login failures here as /login?error=<code> */}
      {error && (
        <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
          {errorMessage(error)}
        </p>
      )}
      <div className="space-y-2">
        {LOGIN_PROVIDERS.map((p) => (
          <SignInButton key={p.id} provider={p.id} label={`Sign in with ${p.name}`} redirectTo={redirectTo} />
        ))}
      </div>
    </div>
  );
}

/**
 * Turn an error CODE from the URL into a friendly message.
 * We show only messages we wrote – never the raw URL value – so nobody can craft a link
 * that makes our login page display their text ("Call this number for support…").
 */
function errorMessage(code: string | string[]): string {
  switch (code) {
    case "EmailNotVerified": // from our signIn callback in auth.ts
      return "Your email address isn't verified with that provider. Verify it there (e.g. GitHub → Settings → Emails), then try again.";
    case "OAuthAccountNotLinked": // that login is already attached to a different user
      return "That login is already connected to another account. Sign in with the method you used before.";
    case "AccessDenied":
      return "Sign-in was cancelled or not allowed.";
    default:
      return "Sign-in failed. Please try again.";
  }
}
