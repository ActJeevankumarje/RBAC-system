// app/api/users/route.ts
// GET /api/users → list of users with their roles. Needs "users:read".
//
// A route.ts file exports functions named after HTTP methods (GET, POST, ...).
// Reading data never changes anything, so no CSRF check is needed for GET.

import { withApiErrors } from "@/lib/api/handler";
import { requireApiPermission } from "@/lib/authz/api-guards";
import { listUsers } from "@/lib/dal/users";

export const GET = withApiErrors(async () => {
  await requireApiPermission("users:read"); // 401 / 403 as JSON
  const users = await listUsers(); // DAL checks again (defence in depth)
  return Response.json({ users }); // Dates become ISO strings in JSON
});
