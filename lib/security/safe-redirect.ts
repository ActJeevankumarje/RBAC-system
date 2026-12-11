// lib/security/safe-redirect.ts
// Protects against OPEN REDIRECTS.
//
// The attack: someone sends a victim this link
//   https://our-app.com/login?callbackUrl=https://evil.com
// The victim logs in for real (on Google, it all looks legit), and then OUR app
// forwards them to evil.com, which can show a fake "session expired, re-enter
// your password" page. Because the link started on our domain, the victim trusts it.
//
// The fix: only ever redirect to paths INSIDE our own app.

/**
 * Returns `value` if it is a safe in-app path (like "/reports?tab=2"),
 * otherwise returns `fallback`.
 */
export function safeRedirectPath(value: unknown, fallback = "/"): string {
  // searchParams values can be string | string[] | undefined → only accept a single string.
  if (typeof value !== "string") return fallback;

  // Must be a path on our site: starts with exactly one "/".
  if (!value.startsWith("/")) return fallback; // "https://evil.com", "evil.com"
  if (value.startsWith("//")) return fallback; // "//evil.com" = protocol-relative URL → another site!
  if (value.startsWith("/\\")) return fallback; // "/\evil.com" → some browsers treat "\" like "/"

  // Don't send people back to the login page after logging in (pointless loop).
  if (value === "/login" || value.startsWith("/login?")) return fallback;

  return value;
}
