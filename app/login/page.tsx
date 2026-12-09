// app/login/page.tsx
// Public login page. If you're already signed in, it sends you home.
// Static card shell + a dynamic part (inside <Suspense>) that reads the session
// and the ?error= query param – see app/page.tsx for why.

import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getSession } from "@/auth";
import { SignInWithGoogleButton } from "@/components/auth-buttons";

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <div className="w-full max-w-sm space-y-6 rounded-xl border border-zinc-200 p-8 dark:border-zinc-800">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold">RBAC System</h1>
          <p className="text-sm text-zinc-500">Sign in to continue. We never see your password.</p>
        </div>

        {/* Pass the searchParams PROMISE down; it's awaited inside Suspense. */}
        <Suspense fallback={null}>
          <LoginStatus searchParams={searchParams} />
        </Suspense>

        <SignInWithGoogleButton />
      </div>
    </main>
  );
}

async function LoginStatus({ searchParams }: { searchParams: PageProps<"/login">["searchParams"] }) {
  // Already logged in? No need to be here.
  const session = await getSession();
  if (session) redirect("/");

  // Auth.js sends login failures here as /login?error=<code>
  const { error } = await searchParams;
  if (!error) return null;

  return (
    <p className="rounded-md bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
      Sign-in failed ({String(error)}). Please try again.
    </p>
  );
}
