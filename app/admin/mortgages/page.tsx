import { requireRole } from "@/lib/auth";
import { getPrisma } from "@/lib/prisma";
import Link from "next/link";

export const dynamic = "force-dynamic";

function money(value: number | null | undefined) {
  return value == null ? "—" : `$${value.toLocaleString()}`;
}

export default async function MortgageAdminPage() {
  await requireRole(["ADMIN"]);
  const prisma = await getPrisma();

  const applications = await prisma.application.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      borrower: {
        select: { firstName: true, lastName: true, email: true },
      },
      underwriting: true,
    },
  });

  return (
    <main className="min-h-screen bg-slate-950 text-white px-6 md:px-10 py-10 space-y-8">
      <header>
        <h1 className="text-3xl font-bold text-emerald-400">Mortgage Pipeline</h1>
        <p className="text-sm text-slate-400 mt-2">
          Mortgage applications, recorded underwriting information, and current workflow status.
        </p>
      </header>

      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
          <p className="text-sm text-slate-400">Applications Loaded</p>
          <p className="text-2xl font-semibold">{applications.length}</p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
          <p className="text-sm text-slate-400">With Underwriting Records</p>
          <p className="text-2xl font-semibold">
            {applications.filter((item) => item.underwriting).length}
          </p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
          <p className="text-sm text-slate-400">Awaiting Recorded Decision</p>
          <p className="text-2xl font-semibold">
            {applications.filter((item) => !item.underwriting?.decision).length}
          </p>
        </div>
      </section>

      <section className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-900">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-800 text-slate-400">
            <tr>
              <th className="p-4">Borrower</th>
              <th className="p-4">Application</th>
              <th className="p-4">Loan Amount</th>
              <th className="p-4">Stage</th>
              <th className="p-4">Status</th>
              <th className="p-4">Recorded Decision</th>
              <th className="p-4">Review</th>
            </tr>
          </thead>
          <tbody>
            {applications.map((application) => {
              const borrowerName = [
                application.borrower?.firstName,
                application.borrower?.lastName,
              ].filter(Boolean).join(" ") || application.borrower?.email || "Unlinked borrower";

              return (
                <tr key={application.id} className="border-b border-slate-800/70">
                  <td className="p-4">
                    <div>{borrowerName}</div>
                    <div className="text-xs text-slate-500">
                      {application.borrower?.email ?? ""}
                    </div>
                  </td>
                  <td className="p-4">
                    <div className="font-mono text-xs">{application.id}</div>
                    <div className="text-xs text-slate-400">
                      {application.propertyAddress ?? "Property not listed"}
                    </div>
                  </td>
                  <td className="p-4">{money(application.loanAmount)}</td>
                  <td className="p-4">{application.stage}</td>
                  <td className="p-4">{application.status}</td>
                  <td className="p-4">
                    {application.underwriting?.decision ?? "Not recorded"}
                  </td>
                  <td className="p-4">
                    <Link
                      href={`/admin/mortgages/${application.id}`}
                      className="text-emerald-400 hover:underline"
                    >
                      Review
                    </Link>
                  </td>
                </tr>
              );
            })}
            {applications.length === 0 && (
              <tr>
                <td colSpan={7} className="p-6 text-slate-400">
                  No mortgage applications found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </section>
    </main>
  );
}
