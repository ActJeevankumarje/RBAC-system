// prisma/seed.ts
// Puts the required starting data (permissions + built-in roles) into the database.
// Run with:  npx prisma db seed
//
// IDEMPOTENT: safe to run any number of times – it always ends in the same state.

import "dotenv/config"; // this script runs outside Next.js, so load .env ourselves
import { PrismaClient } from "../app/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { ALL_PERMISSIONS, PERMISSIONS, type Permission } from "../lib/authz/permissions";

// A short-lived script gets its own client (no Next.js hot reload here, so no singleton needed).
const db = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }),
});

// ---------------------------------------------------------------------
// The permission matrix: which built-in role gets which permissions.
// `Permission[]` means a typo here is a compile error.
// ---------------------------------------------------------------------
const SYSTEM_ROLES: { name: string; description: string; permissions: Permission[] }[] = [
  {
    name: "viewer",
    description: "Default role for every new user. Read-only basics.",
    permissions: ["dashboard:view"],
  },
  {
    name: "editor",
    description: "Can see reports and the user list.",
    permissions: ["dashboard:view", "reports:view", "users:read"],
  },
  {
    name: "admin",
    description: "Full access, including managing users and roles.",
    permissions: ALL_PERMISSIONS, // admin automatically gets any permission added later
  },
];

async function main() {
  // 1) Permissions: upsert every key from the catalog.
  for (const key of ALL_PERMISSIONS) {
    await db.permission.upsert({
      where: { key },                                  // look it up by its unique key
      update: { description: PERMISSIONS[key] },       // exists  -> refresh description
      create: { key, description: PERMISSIONS[key] },  // missing -> create it
    });
  }
  console.log(`✔ ${ALL_PERMISSIONS.length} permissions`);

  // 2) Roles + their permission links.
  for (const roleDef of SYSTEM_ROLES) {
    const role = await db.role.upsert({
      where: { name: roleDef.name },
      update: { description: roleDef.description, isSystem: true },
      create: { name: roleDef.name, description: roleDef.description, isSystem: true },
    });

    // Find the DB ids of the permissions this role should have.
    const permissions = await db.permission.findMany({
      where: { key: { in: roleDef.permissions } },
      select: { id: true },
    });

    // Sync the links in ONE transaction: either all of it happens or none of it.
    await db.$transaction([
      // remove links that are no longer in the matrix
      db.rolePermission.deleteMany({
        where: { roleId: role.id, permissionId: { notIn: permissions.map((p) => p.id) } },
      }),
      // add missing links; skipDuplicates = ignore links that already exist
      db.rolePermission.createMany({
        data: permissions.map((p) => ({ roleId: role.id, permissionId: p.id })),
        skipDuplicates: true,
      }),
    ]);

    console.log(`✔ role "${role.name}" → ${roleDef.permissions.join(", ")}`);
  }
}

main()
  .catch((error) => {
    console.error("✖ Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect()); // close the connection pool so the script can exit
