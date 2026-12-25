import { requireRole } from "@/lib/auth";
import { getPrisma } from "@/lib/prisma";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function BorrowersPage() {
  await requireRole(["ADMIN"]);
  const prisma = await getPrisma();

  const borrowers = await prisma.borrower.findMany({
    take: 100,
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      fullName: true,
      email: true,
      phone: true,
      employer: true,
      createdAt: true,
      applications: {
        select: {
          id: true,
          loanAmount: true,
          status: true,
          stage: true,
          createdAt: true,
        },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  return (
    <main className="min-h-screen bg-slate-950 text-white p-6 space-y-6">
      <header>
        <h1 className="text-3xl font-bold">Borrowers</h1>
        <p className="text-sm text-slate-400 mt-2">
          Borrower accounts and their linked mortgage applications.
        </p>
      </header>

      <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-900">
        <table className="min-w-full text-sm text-left">
          <thead className="bg-slate-800 text-slate-300">
            <tr>
              <th className="p-3">Name</th>
              <th className="p-3">Email</th>
              <th className="p-3">Phone</th>
              <th className="p-3">Employer</th>
              <th className="p-3">Applications</th>
              <th className="p-3">Latest Application</th>
              <th className="p-3">Created</th>
            </tr>
          </thead>
          <tbody>
            {borrowers.map((borrower) => {
              const latest = borrower.applications[0];
              return (
                <tr key={borrower.id} className="border-t border-slate-800">
                  <td className="p-3">
                    {borrower.fullName ||
                      `${borrower.firstName} ${borrower.lastName}`}
                  </td>
                  <td className="p-3">{borrower.email}</td>
                  <td className="p-3">{borrower.phone ?? "—"}</td>
                  <td className="p-3">{borrower.employer ?? "—"}</td>
                  <td className="p-3">{borrower.applications.length}</td>
                  <td className="p-3">
                    {latest ? (
                      <Link
                        href={`/admin/applications/${latest.id}`}
                        className="text-emerald-400 hover:underline"
                      >
                        {latest.status} · {latest.stage}
                      </Link>
                    ) : "None"}
                  </td>
                  <td className="p-3">
                    {new Date(borrower.createdAt).toLocaleDateString()}
                  </td>
                </tr>
              );
            })}
            {borrowers.length === 0 && (
              <tr>
                <td colSpan={7} className="p-5 text-slate-400">
                  No borrowers found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-slate-500">
        Showing up to 100 borrowers.
      </p>
    </main>
  );
}
