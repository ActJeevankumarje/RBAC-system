// lib/api/handler.ts
// Wraps an API route handler so that thrown HttpErrors become JSON responses.
//
// Without it, every route would need its own try/catch. With it, a route is just:
//   export const GET = withApiErrors(async () => {
//     await requireApiPermission("users:read");   // may throw 401/403
//     return Response.json({ ... });
//   });

import { unstable_rethrow } from "next/navigation";
import { HttpError } from "@/lib/authz/errors";

// A route handler: receives the request (+ a context with URL params) and returns a Response.
// <Ctx> is a GENERIC: "whatever context type the wrapped route uses" – we pass it through unchanged.
type RouteHandler<Ctx> = (request: Request, context: Ctx) => Promise<Response>;

export function withApiErrors<Ctx>(handler: RouteHandler<Ctx>): RouteHandler<Ctx> {
  // We return a NEW function that calls the original inside try/catch.
  return async (request, context) => {
    try {
      return await handler(request, context);
    } catch (error) {
      // Next.js uses thrown signals internally (e.g. to stop prerendering, or from
      // redirect()/forbidden()). Those are not OUR errors – hand them back to Next.
      unstable_rethrow(error);

      // Our own errors: the status code is part of the error.
      if (error instanceof HttpError) {
        return Response.json({ error: error.message }, { status: error.status });
      }

      // Anything else is a bug. Log details on the server, but never send them to
      // the client (stack traces can reveal internals).
      console.error("[api] Unexpected error:", error);
      return Response.json({ error: "Internal server error" }, { status: 500 });
    }
  };
}
