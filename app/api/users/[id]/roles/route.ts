// app/api/users/[id]/roles/route.ts
// POST   /api/users/<id>/roles   body { "role": "editor" }  → give the user a role
// DELETE /api/users/<id>/roles   body { "role": "editor" }  → take it away
// Both need "users:manage" and must come from our own origin (CSRF check).

import { withApiErrors } from "@/lib/api/handler";
import { requireApiPermission } from "@/lib/authz/api-guards";
import { BadRequestError } from "@/lib/authz/errors";
import { assertSameOrigin } from "@/lib/security/same-origin";
import { assignRole, removeRole } from "@/lib/dal/user-roles";

// RouteContext<"..."> is a global type Next generates: it knows this route has an [id] param.
type Ctx = RouteContext<"/api/users/[id]/roles">;

export const POST = withApiErrors(async (request: Request, ctx: Ctx) => {
  assertSameOrigin(request); // 1. CSRF: cheap, so check first
  await requireApiPermission("users:manage"); // 2. 401 / 403
  const { id } = await ctx.params; // 3. [id] from the URL (a Promise in Next 16)
  const role = await readRoleName(request); // 4. validate the body → 400 if bad

  const { assigned } = await assignRole(id, role);
  // 201 Created = a new assignment was made; 200 = it already existed.
  return Response.json({ userId: id, role, assigned }, { status: assigned ? 201 : 200 });
});

export const DELETE = withApiErrors(async (request: Request, ctx: Ctx) => {
  assertSameOrigin(request);
  await requireApiPermission("users:manage");
  const { id } = await ctx.params;
  const role = await readRoleName(request);

  const { removed } = await removeRole(id, role);
  return Response.json({ userId: id, role, removed });
});

/**
 * Read { "role": "<name>" } from the request body.
 * The body comes from OUTSIDE, so it's `unknown` until we've checked its shape.
 */
async function readRoleName(request: Request): Promise<string> {
  const body: unknown = await request.json().catch(() => null); // invalid JSON → null

  if (
    typeof body !== "object" ||
    body === null ||
    !("role" in body) ||
    typeof body.role !== "string" ||
    body.role.trim() === ""
  ) {
    throw new BadRequestError('Expected a JSON body like { "role": "editor" }');
  }
  return body.role.trim();
}
