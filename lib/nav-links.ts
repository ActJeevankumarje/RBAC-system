// lib/nav-links.ts
// One list of the app's main areas, used by BOTH the header nav and the home page cards.
// Each link says which permission it needs, so the UI can hide links the user can't use.
//
// Remember: hiding a link is only for a nicer experience. The real protection is the
// requirePermission() call at the top of each page (and inside the DAL).

import type { Permission } from "@/lib/authz/permissions";

export type NavLink = {
  href: string;
  label: string;
  needs: Permission; // typed: a typo like "report:view" will not compile
};

export const NAV_LINKS: NavLink[] = [
  { href: "/dashboard", label: "Dashboard", needs: "dashboard:view" },
  { href: "/reports", label: "Reports", needs: "reports:view" },
  { href: "/admin/users", label: "Users", needs: "users:read" },
  { href: "/admin/roles", label: "Roles", needs: "roles:read" },
];
