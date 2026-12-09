// lib/authz/permissions.ts
// THE catalog of every permission in the system – the single source of truth.
//   - prisma/seed.ts writes these into the Permission table
//   - app code (Step 6+) uses the `Permission` type so only real keys compile
//
// Naming convention: "resource:action"
// To add a permission: add it here, give it to roles in prisma/seed.ts, re-run the seed.

export const PERMISSIONS = {
  "dashboard:view": "See the dashboard",
  "reports:view": "See the reports page",
  "users:read": "See the list of users",
  "users:manage": "Assign and remove roles on users",
  "roles:read": "See roles and their permissions",
  "roles:manage": "Change which permissions a role has",
} as const;

// A TypeScript type that is exactly the union of the keys above:
//   "dashboard:view" | "reports:view" | "users:read" | ...
// So requirePermission("user:manage") (typo) becomes a compile error.
export type Permission = keyof typeof PERMISSIONS;

// Handy list form: ["dashboard:view", "reports:view", ...]
export const ALL_PERMISSIONS = Object.keys(PERMISSIONS) as Permission[];
