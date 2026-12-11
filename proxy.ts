// proxy.ts
// Next 16's renamed "middleware". Runs BEFORE every matching request.
//
// Its ONLY job here: an OPTIMISTIC authentication check.
//   "Is there a session cookie at all?"  No  → send to /login (pages) or 401 (APIs).
//                                         Yes → let the request through.
//
// It does NOT check the database, so it can't tell a real cookie from a fake one,
// and it knows NOTHING about roles or permissions. That's deliberate:
//   - it runs on every request (page loads, prefetches…) so it must be fast;
//   - the REAL checks live in the pages/APIs (requireUser / requirePermission).
// Think of it as a bouncer who only checks that you're holding *a* ticket.
// The ticket inspector inside (the page guard) checks whether it's valid.

import { NextResponse, type NextRequest } from "next/server";

// Auth.js names the cookie differently on http (local dev) and https (production).
const SESSION_COOKIE_NAMES = ["authjs.session-token", "__Secure-authjs.session-token"];

// Pages anyone may open without being logged in.
function isPublicPath(pathname: string): boolean {
  return pathname === "/login" || pathname.startsWith("/login/");
}

function hasSessionCookie(request: NextRequest): boolean {
  return SESSION_COOKIE_NAMES.some((name) => request.cookies.has(name));
}

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (isPublicPath(pathname) || hasSessionCookie(request)) {
    return NextResponse.next(); // carry on to the page / API
  }

  // No cookie on a protected API → answer with JSON 401 (a redirect to an HTML page
  // would just confuse a program calling the API).
  if (pathname.startsWith("/api/")) {
    return Response.json({ error: "Not signed in" }, { status: 401 });
  }

  // No cookie on a protected page → go log in, and remember where you were going.
  const loginUrl = new URL("/login", request.url);
  loginUrl.searchParams.set("callbackUrl", pathname + search);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  // Run on everything EXCEPT (negative lookahead "(?!...)"):
  //   api/auth      – Auth.js's own endpoints (Google's callback must work before you have a cookie)
  //   _next/static  – JS/CSS bundles
  //   _next/image   – image optimizer
  //   favicon.ico and image files in /public
  matcher: [
    "/((?!api/auth|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
