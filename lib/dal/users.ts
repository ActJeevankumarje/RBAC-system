// lib/dal/users.ts
// DATA ACCESS LAYER for users.
//
// Rule of the DAL: pages never touch `db` directly; they call functions here.
// Every function here checks permission FIRST, so even a page that forgets
// its own guard can't leak data ("guard the vault, not just the front door").

// Build-time tripwire: if a Client Component (browser code) ever imports this
// file, the build fails. Database code and secrets never reach the browser.
import "server-only";

import { db } from "@/lib/db";
import { requirePermission } from "@/lib/authz/guards";

// DTO (Data Transfer Object): ONLY the fields a page needs.
// Notice what's NOT here: accounts (Google tokens!), sessions, emailVerified…
export type UserListItem = {
  id: string;
  name: string | null;
  email: string | null;
  image: string | null;
  createdAt: Date;
  roles: string[]; // role names, e.g. ["editor"]
};

/** Everyone in the system with their roles. Needs `users:read`. */
export async function listUsers(): Promise<UserListItem[]> {
  await requirePermission("users:read"); // ← the check lives WITH the data

  const users = await db.user.findMany({
    orderBy: { createdAt: "asc" },
    // `select` = an ALLOW-LIST of columns. Safer than `include`, which pulls
    // whole related rows (and then it's easy to leak a token by accident).
    select: {
      id: true,
      name: true,
      email: true,
      image: true,
      createdAt: true,
      roles: { select: { role: { select: { name: true } } } },
    },
  });

  // Flatten the nested Prisma shape into our tidy DTO.
  return users.map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    image: u.image,
    createdAt: u.createdAt,
    roles: u.roles.map((ur) => ur.role.name).sort(),
  }));
}
