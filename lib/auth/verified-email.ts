// lib/auth/verified-email.ts
// "Did the login provider actually VERIFY this email address?"
//
// Why it matters: we use the email to (1) link a new login method to an existing user
// (allowDangerousEmailAccountLinking in auth.ts) and (2) grant the first admin role
// (ADMIN_EMAILS, lib/authz/provisioning.ts). An UNVERIFIED email is just text someone
// typed – trusting it would let an attacker log in as another person or become admin.
//
// Deny by default: unknown provider, missing data or a failed API call -> false.

import "server-only";

import type { Account, Profile } from "next-auth";

type Input = {
  account: Account | null | undefined;
  profile: Profile | undefined;
  email: string | null | undefined; // the email Auth.js will use for this login
};

export async function isProviderEmailVerified({ account, profile, email }: Input): Promise<boolean> {
  if (!account || !email) return false;

  switch (account.provider) {
    case "google":
      // Google puts the answer straight into the profile (an OpenID Connect "claim").
      return profile?.email_verified === true;

    case "github":
      // GitHub's profile has no such field – we must ask its API, using the access token
      // GitHub just gave us for this login.
      return isGitHubEmailVerified(account.access_token, email);

    default:
      return false; // a provider we haven't reviewed: don't trust its emails
  }
}

/** Shape of one entry from GitHub's GET /user/emails (only the fields we use). */
type GitHubEmail = { email: string; verified: boolean };

async function isGitHubEmailVerified(accessToken: string | undefined, email: string): Promise<boolean> {
  if (!accessToken) return false;

  try {
    const res = await fetch("https://api.github.com/user/emails", {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: "application/vnd.github+json",
        "User-Agent": "rbac-system", // GitHub's API rejects requests without one
      },
      signal: AbortSignal.timeout(5000), // don't hang the login forever if GitHub is slow
    });
    if (!res.ok) return false;

    const emails = (await res.json()) as GitHubEmail[];
    // Find THIS email in the account's list (emails are case-insensitive) and read its flag.
    const match = emails.find((e) => e.email.toLowerCase() === email.toLowerCase());
    return match?.verified === true;
  } catch {
    return false; // network error / timeout / bad JSON -> treat as not verified
  }
}
