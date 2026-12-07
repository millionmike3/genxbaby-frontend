import { auth } from "@/lib/auth";
import { getPrisma } from "@/lib/db/prisma";

export default async function BorrowerPortalOverviewPage() {
  const session = await auth();

  if (!session || session.role !== "BORROWER" || !session.borrowerId) {
    return (
      <main className="min-h-screen flex items-center justify-center text-white bg-slate-900">
        Unauthorized: borrower access required
      </main>
    );
  }

  const prisma = await getPrisma();

  const borrower = await prisma.borrower.findUnique({
    where: { id: session.borrowerId },
    include: {
      applications: {
        orderBy: { createdAt: "desc" },
        take: 1,
        include: {
          underwriting: true,
          fraudEvents: true,
          documents: true,
        },
      },
      riskScore: true,
      behaviorScore: true,
      financialScore: true,
    },
  });

  if (!borrower) {
    return (
      <main className="min-h-screen flex items-center justify-center text-white bg-slate-900">
        Borrower record not found
      </main>
    );
  }

  const latestApp = borrower.applications[0] ?? null;

  return (
    <main className="px-6 md:px-12 lg:px-20 py-16 text-white bg-slate-900">
      <h1 className="text-4xl font-bold mb-4">Borrower Portal</h1>

      <p className="text-slate-300 mb-8">
        Welcome, {borrower.fullName ?? session.email}. This view is powered by
        your live application, underwriting, fraud, and document records.
      </p>

      <section className="grid md:grid-cols-3 gap-6 mb-10">
        <div className="bg-slate-800/70 border border-slate-700 rounded-xl p-5">
          <h2 className="text-lg font-semibold mb-2">Risk Score</h2>
          <p className="text-3xl font-bold">
            {borrower.riskScore?.score?.toFixed(2) ?? "—"}
          </p>
          <p className="text-xs text-slate-400 mt-2">
            Borrower risk assessment.
          </p>
        </div>

        <div className="bg-slate-800/70 border border-slate-700 rounded-xl p-5">
          <h2 className="text-lg font-semibold mb-2">Behavior Score</h2>
          <p className="text-3xl font-bold">
            {borrower.behaviorScore?.behaviorScore?.toFixed(2) ?? "—"}
          </p>
          <p className="text-xs text-slate-400 mt-2">
            Borrower behavioral assessment.
          </p>
        </div>

        <div className="bg-slate-800/70 border border-slate-700 rounded-xl p-5">
          <h2 className="text-lg font-semibold mb-2">Financial Score</h2>
          <p className="text-3xl font-bold">
            {borrower.financialScore?.financialScore?.toFixed(2) ?? "—"}
          </p>
          <p className="text-xs text-slate-400 mt-2">
            Borrower financial assessment.
          </p>
        </div>
      </section>

      <section className="bg-slate-800/70 border border-slate-700 rounded-xl p-6 mb-10">
        <h2 className="text-2xl font-semibold mb-4">Current Application</h2>

        {latestApp ? (
          <div className="grid md:grid-cols-2 gap-6">
            <div className="space-y-2 text-slate-300">
              <p>
                <span className="font-semibold">Loan Type:</span>{" "}
                {latestApp.loanType ?? "—"}
              </p>
              <p>
                <span className="font-semibold">Status:</span>{" "}
                {latestApp.status}
              </p>
              <p>
                <span className="font-semibold">Property:</span>{" "}
                {latestApp.propertyAddress ?? "—"}
              </p>
              <p>
                <span className="font-semibold">Purchase Price:</span>{" "}
                {latestApp.purchasePrice != null
                  ? `$${latestApp.purchasePrice.toLocaleString()}`
                  : "—"}
              </p>
              <p>
                <span className="font-semibold">Loan Amount:</span>{" "}
                {latestApp.loanAmount != null
                  ? `$${latestApp.loanAmount.toLocaleString()}`
                  : "—"}
              </p>
            </div>

            <div className="space-y-2 text-slate-300">
              <p>
                <span className="font-semibold">Annual Income:</span>{" "}
                {latestApp.incomeAnnual != null
                  ? `$${latestApp.incomeAnnual.toLocaleString()}`
                  : "—"}
              </p>
              <p>
                <span className="font-semibold">Underwriting:</span>{" "}
                {latestApp.underwriting?.status ??
                  latestApp.underwritingStatus ??
                  "Pending"}
              </p>
            </div>
          </div>
        ) : (
          <p className="text-slate-400">No application found.</p>
        )}
      </section>
    </main>
  );
}