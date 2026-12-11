// app/reports/page.tsx
// Protected page: needs "reports:view" (editor and admin have it, viewer does NOT).
// A viewer who opens /reports gets the 403 page (app/forbidden.tsx).
// Data comes from the DAL, which checks the permission AGAIN (defence in depth).

import { Suspense } from "react";
import Link from "next/link";
import { requirePermission } from "@/lib/authz/guards";
import { getReportSummary } from "@/lib/dal/reports";

export default function ReportsPage() {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 space-y-6 p-6">
      <Link href="/" className="text-sm text-zinc-500 hover:underline">
        ← Home
      </Link>
      <h1 className="text-2xl font-semibold">Reports</h1>

      <Suspense fallback={<p className="text-sm text-zinc-500">Checking access…</p>}>
        <ReportsContent />
      </Suspense>
    </main>
  );
}

async function ReportsContent() {
  // Page-level guard: the "front door". Gives an early, clear 403.
  await requirePermission("reports:view");

  // The DAL guards the "vault" too – this would 403 even without the line above.
  const { totalUsers, usersPerRole, signupsPerMonth } = await getReportSummary();

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-zinc-200 p-6 dark:border-zinc-800">
        <p className="text-sm text-zinc-500">Total users</p>
        <p className="text-3xl font-semibold">{totalUsers}</p>
      </section>

      <section className="space-y-2">
        <h2 className="font-medium">Users per role</h2>
        <table className="w-full text-left text-sm">
          <tbody>
            {usersPerRole.map((row) => (
              <tr key={row.role} className="border-t border-zinc-200 dark:border-zinc-800">
                <td className="py-2">{row.role}</td>
                <td className="py-2 text-right">{row.users}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="space-y-2">
        <h2 className="font-medium">Sign-ups per month</h2>
        <table className="w-full text-left text-sm">
          <tbody>
            {signupsPerMonth.map((row) => (
              <tr key={row.month} className="border-t border-zinc-200 dark:border-zinc-800">
                <td className="py-2">{row.month}</td>
                <td className="py-2 text-right">{row.signups}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
