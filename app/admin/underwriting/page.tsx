import { requireRole } from "@/lib/auth";
import { getPrisma } from "@/lib/prisma";
import Link from "next/link";

export const dynamic = "force-dynamic";

function formatCurrency(value: number | null | undefined) {
  return value == null ? "—" : `$${value.toLocaleString()}`;
}

function formatPercent(value: number | null | undefined) {
  return value == null ? "—" : `${value.toFixed(1)}%`;
}

export default async function AdminUnderwritingQueuePage() {
  await requireRole(["ADMIN"]);
  const prisma = await getPrisma();

  const applications = await prisma.application.findMany({
    where: {
      OR: [
        { status: "PRICED" },
        { status: "FRAUD_REVIEW" },
        { status: "UW_REVIEW" },
        { status: "UW_PENDING" },
      ],
    },
    orderBy: { createdAt: "desc" },
    include: {
      borrower: {
        select: { firstName: true, lastName: true, email: true },
      },
      underwriting: true,
    },
  });

  return (
    <main className="min-h-screen bg-black text-white p-6 pt-12 space-y-6">
      <header>
        <h1 className="text-3xl font-bold text-emerald-400">Underwriting Queue</h1>
        <p className="text-sm text-slate-400 mt-2">
          Read-only view of applications and decisions recorded by the underwriting service.
        </p>
      </header>

      <div className="overflow-x-auto bg-neutral-900 border border-neutral-700 rounded-xl">
        <table className="w-full text-left text-sm">
          <thead className="text-slate-300 border-b border-neutral-700">
            <tr>
              <th className="p-3">Borrower</th>
              <th className="p-3">Application / Loan</th>
              <th className="p-3">DTI / LTV</th>
              <th className="p-3">Risk / Fraud</th>
              <th className="p-3">Recorded Decision</th>
              <th className="p-3">Action</th>
            </tr>
          </thead>
          <tbody>
            {applications.map((application) => {
              const borrowerName = [
                application.borrower?.firstName,
                application.borrower?.lastName,
              ].filter(Boolean).join(" ") || application.borrower?.email || "Borrower not linked";

              return (
                <tr key={application.id} className="border-b border-neutral-800">
                  <td className="p-3">
                    <div>{borrowerName}</div>
                    <div className="text-xs text-slate-500">{application.borrower?.email ?? ""}</div>
                  </td>
                  <td className="p-3">
                    <div className="font-mono text-xs">{application.id}</div>
                    <div>{formatCurrency(application.loanAmount)}</div>
                    <div className="text-xs text-slate-500">{application.propertyAddress ?? "—"}</div>
                  </td>
                  <td className="p-3">
                    <div>DTI: {formatPercent(application.underwriting?.dti)}</div>
                    <div>LTV: {formatPercent(application.underwriting?.ltv)}</div>
                  </td>
                  <td className="p-3">
                    <div>Risk: {application.underwriting?.riskScore ?? "—"}</div>
                    <div>Fraud: {application.underwriting?.fraudScore ?? application.fraudScore ?? "—"}</div>
                  </td>
                  <td className="p-3">
                    <div>{application.underwriting?.decision ?? "Not recorded"}</div>
                    <div className="text-xs text-slate-400">
                      {application.underwriting?.status ?? application.status}
                    </div>
                  </td>
                  <td className="p-3">
                    <Link
                      href={`/admin/mortgages/${application.id}`}
                      className="text-emerald-400 underline"
                    >
                      Review
                    </Link>
                  </td>
                </tr>
              );
            })}
            {applications.length === 0 && (
              <tr><td colSpan={6} className="p-4 text-slate-400">No applications currently match these queue statuses.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </main>
  );
}

