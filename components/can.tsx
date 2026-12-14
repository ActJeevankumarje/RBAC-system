// components/can.tsx
// <Can permission="reports:view"> ...shown only if allowed... </Can>
//
// A SERVER component: the permission check runs on the server, so a user without the
// permission never even receives the hidden HTML in their browser.
//
// This is for user experience only (don't show buttons that would just give a 403).
// It is NOT security: the page / action / API behind the button must still check.
//
// It's cheap to use many times on one page: getMyPermissions() is wrapped in React cache(),
// so all <Can>s in one request share a single database lookup.
//
// Because it reads the session, put it inside <Suspense> (Next 16 Cache Components rule).

import type { ReactNode } from "react";
import { hasPermission } from "@/lib/authz/guards";
import type { Permission } from "@/lib/authz/permissions";

type CanProps = {
  permission: Permission;
  children: ReactNode;
  /** What to show instead when not allowed. Default: nothing. */
  fallback?: ReactNode;
};

export async function Can({ permission, children, fallback = null }: CanProps) {
  const allowed = await hasPermission(permission);
  return allowed ? children : fallback;
}
