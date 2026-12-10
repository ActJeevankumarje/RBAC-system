// auth.ts
// AUTHENTICATION config – answers ONLY "who is the user?".
// Nothing about roles or permissions lives here (that's lib/authz/).
//
// Exports used across the app:
//   auth()     -> "who is making this request?" (returns the session or null)
//   signIn()   -> start a login (redirects to Google)
//   signOut()  -> end the session (deletes the Session row + cookie)
//   handlers   -> the GET/POST handlers for /api/auth/* (see app/api/auth/[...nextauth]/route.ts)

import { connection } from "next/server";
import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { db } from "@/lib/db";
import { provisionNewUser } from "@/lib/authz/provisioning";

export const { handlers, auth, signIn, signOut } = NextAuth({
  // The adapter is how Auth.js reads/writes OUR tables (User, Account, Session)
  // through our single Prisma client.
  adapter: PrismaAdapter(db),

  // Identity providers. Google reads AUTH_GOOGLE_ID / AUTH_GOOGLE_SECRET from .env automatically.
  // Adding GitHub later = one more entry here; the Account table already supports it.
  providers: [Google],

  session: {
    strategy: "database",        // cookie holds a random token; the Session row is the truth
    maxAge: 30 * 24 * 60 * 60,   // session lives 30 days...
    updateAge: 24 * 60 * 60,     // ...and its expiry is extended at most once a day while in use
  },

  // Use our own /login page instead of Auth.js's built-in one.
  // Login errors also land there as /login?error=...
  pages: {
    signIn: "/login",
    error: "/login",
  },

  callbacks: {
    // By default the session only contains name/email/image.
    // We add the user's id – authorization (Step 6) looks up roles by User.id.
    session({ session, user }) {
      session.user.id = user.id;
      return session;
    },
  },

  events: {
    // Fired ONCE per person: right after Auth.js creates a brand-new User row (first login).
    // Authentication's job ends here – we hand over to the authorization layer,
    // which decides the user's starting role. auth.ts stays free of role logic.
    async createUser({ user }) {
      if (!user.id) return; // always set by the Prisma adapter; this check satisfies TypeScript
      await provisionNewUser({ id: user.id, email: user.email });
    },
  },
});

/**
 * "Who is making this request?" – use this in pages/components instead of calling auth() directly.
 *
 * Why the wrapper: a session only exists for a real incoming request. `await connection()`
 * tells Next.js "stop prerendering here, wait for the request". Without it, Next 16 (Cache
 * Components) tries to pre-build the page and trips over random values Auth.js generates
 * internally (crypto.getRandomValues) before it reads the cookie.
 */
export async function getSession() {
  await connection();
  return auth();
}
