// lib/auth/providers.ts
// The login providers we offer, in ONE place. Used by the login page (buttons) and the
// dashboard ("Login methods"). Adding a provider = add it here + in auth.ts + its .env keys.
// No "server-only": just names, safe anywhere.

export const LOGIN_PROVIDERS = [
  { id: "google", name: "Google" },
  { id: "github", name: "GitHub" },
] as const;

// "google" | "github" – derived from the list above, like the Permission type in Step 6.
export type LoginProviderId = (typeof LOGIN_PROVIDERS)[number]["id"];
