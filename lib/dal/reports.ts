// lib/dal/reports.ts
// DATA ACCESS LAYER for the reports page: real statistics instead of fake data.

import "server-only";

import { db } from "@/lib/db";
import { requirePermission } from "@/lib/authz/guards";

const MONTHS_TO_SHOW = 6;

export type ReportSummary = {
  totalUsers: number;
  usersPerRole: { role: string; users: number }[];
  signupsPerMonth: { month: string; signups: number }[]; // oldest → newest
};

/** Headline numbers for the reports page. Needs `reports:view`. */
export async function getReportSummary(): Promise<ReportSummary> {
  await requirePermission("reports:view");

  // First day of the month, MONTHS_TO_SHOW - 1 months ago (UTC), e.g. 1 July.
  const now = new Date();
  const since = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (MONTHS_TO_SHOW - 1), 1));

  // Three independent queries → run them at the same time.
  const [totalUsers, roles, recentUsers] = await Promise.all([
    db.user.count(),
    db.role.findMany({
      orderBy: { name: "asc" },
      select: { name: true, _count: { select: { users: true } } },
    }),
    // Only the createdAt column of recent users – we group them by month below.
    db.user.findMany({
      where: { createdAt: { gte: since } },
      select: { createdAt: true },
    }),
  ]);

  // Prisma can't "GROUP BY month" without raw SQL, so we count in JavaScript.
  // Fine for a learning app; a big app would use a SQL query or a stats table.
  const counts = new Map<string, number>(); // "2026-12" → 3
  for (const { createdAt } of recentUsers) {
    const key = monthKey(createdAt);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  // One row per month, including months with 0 sign-ups.
  const signupsPerMonth = Array.from({ length: MONTHS_TO_SHOW }, (_, i) => {
    const d = new Date(Date.UTC(since.getUTCFullYear(), since.getUTCMonth() + i, 1));
    return {
      month: d.toLocaleString("en-US", { month: "short", year: "numeric", timeZone: "UTC" }),
      signups: counts.get(monthKey(d)) ?? 0,
    };
  });

  return {
    totalUsers,
    usersPerRole: roles.map((r) => ({ role: r.name, users: r._count.users })),
    signupsPerMonth,
  };
}

// "2026-12" style key (UTC) so dates from the same month land in the same bucket.
function monthKey(d: Date): string {
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}
