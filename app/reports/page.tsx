// app/reports/page.tsx
// Protected page: needs "reports:view" (editor and admin have it, viewer does NOT).
// A viewer who opens /reports gets the 403 page (app/forbidden.tsx).

import { Suspense } from "react";
import Link from "next/link";
import { requirePermission } from "@/lib/authz/guards";

// Pretend data. In a real app this would come from the database (Step 8: DAL).
const MONTHLY_REPORT = [
  { month: "September", signups: 42, activeUsers: 310 },
  { month: "October", signups: 57, activeUsers: 348 },
  { month: "November", signups: 61, activeUsers: 395 },
];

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
  // Must come FIRST – before anything sensitive is read or rendered.
  await requirePermission("reports:view");

  return (
    <table className="w-full text-left text-sm">
      <thead className="text-zinc-500">
        <tr>
          <th className="py-2">Month</th>
          <th className="py-2">New sign-ups</th>
          <th className="py-2">Active users</th>
        </tr>
      </thead>
      <tbody>
        {MONTHLY_REPORT.map((row) => (
          <tr key={row.month} className="border-t border-zinc-200 dark:border-zinc-800">
            <td className="py-2">{row.month}</td>
            <td className="py-2">{row.signups}</td>
            <td className="py-2">{row.activeUsers}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
