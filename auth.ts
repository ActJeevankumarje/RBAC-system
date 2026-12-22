// auth.ts
// AUTHENTICATION config – answers ONLY "who is the user?".
// Nothing about roles or permissions lives here (that's lib/authz/).
//
// Exports used across the app:
//   auth()     -> "who is making this request?" (returns the session or null)
//   signIn()   -> start a login (redirects to Google or GitHub)
//   signOut()  -> end the session (deletes the Session row + cookie)
//   handlers   -> the GET/POST handlers for /api/auth/* (see app/api/auth/[...nextauth]/route.ts)

import { connection } from "next/server";
import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import GitHub from "next-auth/providers/github";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { db } from "@/lib/db";
import { provisionNewUser } from "@/lib/authz/provisioning";
import { isProviderEmailVerified } from "@/lib/auth/verified-email";

export const { handlers, auth, signIn, signOut } = NextAuth({
  // The adapter is how Auth.js reads/writes OUR tables (User, Account, Session)
  // through our single Prisma client.
  adapter: PrismaAdapter(db),

  // Identity providers. Each reads its keys from .env automatically:
  //   Google -> AUTH_GOOGLE_ID / AUTH_GOOGLE_SECRET,  GitHub -> AUTH_GITHUB_ID / AUTH_GITHUB_SECRET
  // One User can have several Accounts (one per provider) – that's why Account is its own table.
  //
  // allowDangerousEmailAccountLinking: if someone logs in with GitHub and a User with the
  // SAME email already exists (e.g. from Google), attach this login to that User instead of
  // refusing. "Dangerous" because an unverified email would let an attacker take over the
  // account – which is exactly what the signIn callback below prevents: only VERIFIED
  // emails get this far.
  providers: [
    Google({ allowDangerousEmailAccountLinking: true }),
    GitHub({ allowDangerousEmailAccountLinking: true }),
  ],

  session: {
    strategy: "database", // cookie holds a random token; the Session row is the truth
    maxAge: 30 * 24 * 60 * 60, // session lives 30 days...
    updateAge: 24 * 60 * 60, // ...and its expiry is extended at most once a day while in use
  },

  // Use our own /login page instead of Auth.js's built-in one.
  // Login errors also land there as /login?error=...
  pages: {
    signIn: "/login",
    error: "/login",
  },

  callbacks: {
    // THE GATE: runs after the provider says "this is X", BEFORE Auth.js creates a User,
    // links an Account or starts a Session. We only accept identities whose email the
    // provider has verified. That protects both account linking (above) and the
    // ADMIN_EMAILS bootstrap (lib/authz/provisioning.ts), which trust the email.
    //   return true      -> continue the login
    //   return "<url>"   -> stop and send the browser there (nothing is written to the DB)
    async signIn({ account, profile }) {
      // profile.email = the email THIS provider reports (not the one already in our DB).
      const verified = await isProviderEmailVerified({ account, profile, email: profile?.email });
      return verified ? true : "/login?error=EmailNotVerified";
    },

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
