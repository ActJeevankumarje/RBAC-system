// lib/security/same-origin.ts
// CSRF protection for API routes that CHANGE data (POST / PUT / PATCH / DELETE).
//
// The attack: evil.com makes YOUR browser send a request to our API, and the
// browser attaches YOUR session cookie automatically.
//
// The defence: browsers add an `Origin` header saying which site started the
// request, and JavaScript on evil.com can't fake it. We only accept requests
// whose Origin is our own app.
//
// Server Actions get this check built in from Next.js; route handlers don't,
// so we add it ourselves. (SameSite=Lax cookies already block most cross-SITE
// requests – this also blocks cross-ORIGIN ones, e.g. from a sibling subdomain.
// Two independent locks = defence in depth.)

import { ForbiddenError } from "@/lib/authz/errors";

export function assertSameOrigin(request: Request): void {
  const origin = request.headers.get("origin"); // e.g. "http://localhost:3000"
  const ourOrigin = new URL(request.url).origin; // the origin this request was sent TO

  // Missing Origin → reject too. Browsers always send it on POST/DELETE,
  // so a missing header means "not a normal browser request" – deny by default.
  if (!origin || origin !== ourOrigin) {
    throw new ForbiddenError("Cross-origin request blocked");
  }
}
