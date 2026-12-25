import { getPrisma } from "@/lib/prisma";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function AdminConditionsDashboard() {
  const prisma = await getPrisma();

  const applications = await prisma.application.findMany({
    orderBy: { updatedAt: "desc" },
    include: {
      borrower: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
        },
      },
      underwriting: {
        select: {
          status: true,
          decision: true,
          ausFinding: true,
          conditions: true,
          riskScore: true,
          fraudScore: true,
        },
      },
    },
  });

  const cases = applications.filter(
    (application) =>
      application.underwriting &&
      Boolean(application.underwriting.conditions?.trim())
  );

  return (
    <main className="min-h-screen bg-slate-950 text-white p-6 space-y-8">
      <header>
        <h1 className="text-3xl font-bold text-emerald-400">
          Underwriting Conditions
        </h1>
        <p className="text-sm text-slate-400 mt-2">
          Conditions recorded on actual underwriting cases. Condition updates
          remain in the underwriter workflow.
        </p>
      </header>

      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="border border-slate-800 rounded-lg p-4">
          <p className="text-sm text-slate-400">Applications Reviewed</p>
          <p className="text-2xl font-semibold">{applications.length}</p>
        </div>
        <div className="border border-slate-800 rounded-lg p-4">
          <p className="text-sm text-slate-400">Cases With Conditions</p>
          <p className="text-2xl font-semibold">{cases.length}</p>
        </div>
        <div className="border border-slate-800 rounded-lg p-4">
          <p className="text-sm text-slate-400">Cases Without Conditions</p>
          <p className="text-2xl font-semibold">{applications.length - cases.length}</p>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold">Recorded Underwriting Conditions</h2>

        {cases.length === 0 ? (
          <p className="text-sm text-slate-400">
            No underwriting cases currently contain recorded conditions.
          </p>
        ) : (
          cases.map((application) => {
            const borrower = application.borrower;
            const underwriting = application.underwriting!;

            return (
              <article
                key={application.id}
                className="border border-slate-800 bg-slate-900 rounded-xl p-5 space-y-3"
              >
                <div className="flex flex-wrap justify-between gap-3">
                  <div>
                    <h3 className="font-semibold">
                      {borrower
                        ? `${borrower.firstName ?? ""} ${borrower.lastName ?? ""}`.trim() ||
                          borrower.email
                        : "Borrower not linked"}
                    </h3>
                    <p className="text-xs text-slate-500 font-mono">
                      Application: {application.id}
                    </p>
                  </div>
                  <div className="text-sm text-slate-300">
                    {underwriting.status} · {underwriting.decision ?? "Decision pending"}
                  </div>
                </div>

                <div className="text-sm text-slate-300 whitespace-pre-wrap break-words">
                  {underwriting.conditions}
                </div>

                <div className="text-xs text-slate-400">
                  AUS: {underwriting.ausFinding ?? "Not recorded"} ·
                  Risk: {underwriting.riskScore ?? "—"} ·
                  Fraud: {underwriting.fraudScore ?? "—"}
                </div>

                <Link
                  href={`/admin/underwriting/${application.id}`}
                  className="inline-block text-sm text-emerald-400 underline"
                >
                  View Underwriting Application
                </Link>
              </article>
            );
          })
        )}
      </section>
    </main>
  );
}
