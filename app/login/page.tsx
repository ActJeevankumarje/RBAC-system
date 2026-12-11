// app/login/page.tsx
// Public login page (the only page proxy.ts lets through without a cookie).
// Static card shell + a dynamic part (inside <Suspense>) that reads the session
// and the query params (?error=, ?callbackUrl=) – see app/page.tsx for why.

import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getSession } from "@/auth";
import { SignInWithGoogleButton } from "@/components/auth-buttons";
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

  // Already logged in? Go straight to where you were heading.
  const session = await getSession();
  if (session) redirect(redirectTo);

  return (
    <div className="space-y-4">
      {/* Auth.js sends login failures here as /login?error=<code> */}
      {error && (
        <p className="rounded-md bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
          Sign-in failed ({String(error)}). Please try again.
        </p>
      )}
      <SignInWithGoogleButton redirectTo={redirectTo} />
    </div>
  );
}
