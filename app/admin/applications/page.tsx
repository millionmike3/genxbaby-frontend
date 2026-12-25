import { requireRole } from "@/lib/auth";
import { getPrisma } from "@/lib/prisma";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function ApplicationsPage() {
  await requireRole(["ADMIN"]);
  const prisma = await getPrisma();

  const applications = await prisma.application.findMany({
    take: 100,
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      status: true,
      stage: true,
      milestone: true,
      loanAmount: true,
      fraudScore: true,
      underwritingScore: true,
      createdAt: true,
      borrower: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          fullName: true,
          email: true,
        },
      },
    },
  });

  return (
    <main className="min-h-screen bg-slate-950 text-white p-6 space-y-6">
      <header>
        <h1 className="text-3xl font-bold">Applications</h1>
        <p className="text-sm text-slate-400 mt-2">
          Mortgage applications and their recorded workflow status.
        </p>
      </header>

      <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-900">
        <table className="min-w-full text-sm text-left">
          <thead className="bg-slate-800 text-slate-300">
            <tr>
              <th className="p-3">Borrower</th>
              <th className="p-3">Email</th>
              <th className="p-3">Loan Amount</th>
              <th className="p-3">Stage</th>
              <th className="p-3">Status</th>
              <th className="p-3">Fraud Score</th>
              <th className="p-3">UW Score</th>
              <th className="p-3">Created</th>
              <th className="p-3">Details</th>
            </tr>
          </thead>
          <tbody>
            {applications.map((app) => (
              <tr key={app.id} className="border-t border-slate-800">
                <td className="p-3">
                  {app.borrower?.fullName ||
                    [app.borrower?.firstName, app.borrower?.lastName]
                      .filter(Boolean).join(" ") ||
                    "Unlinked borrower"}
                </td>
                <td className="p-3">{app.borrower?.email ?? "—"}</td>
                <td className="p-3">
                  {app.loanAmount == null
                    ? "—"
                    : `$${app.loanAmount.toLocaleString()}`}
                </td>
                <td className="p-3">{app.stage}</td>
                <td className="p-3">{app.status}</td>
                <td className="p-3">{app.fraudScore ?? "—"}</td>
                <td className="p-3">{app.underwritingScore ?? "—"}</td>
                <td className="p-3">
                  {new Date(app.createdAt).toLocaleDateString()}
                </td>
                <td className="p-3">
                  <Link
                    href={`/admin/applications/${app.id}`}
                    className="text-emerald-400 hover:underline"
                  >
                    Open
                  </Link>
                </td>
              </tr>
            ))}
            {applications.length === 0 && (
              <tr>
                <td colSpan={9} className="p-5 text-slate-400">
                  No applications found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-slate-500">
        Showing up to 100 applications.
      </p>
    </main>
  );
}
