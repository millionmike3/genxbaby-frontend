import { auth } from "@/lib/auth";
import { getPrisma } from "@/lib/prisma";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function InvestorDocumentsPage() {
  const session = await auth();

  if (!session || session.role !== "INVESTOR" || !session.userId) {
    redirect("/login");
  }

  const prisma = await getPrisma();
  const investor = await prisma.investor.findFirst({
    where: { userId: session.userId },
    select: { id: true },
  });

  if (!investor) {
    return (
      <main className="space-y-4 p-8 text-white">
        <h1 className="text-4xl font-bold">Document Center</h1>
        <p className="text-slate-400">Investor profile not found.</p>
      </main>
    );
  }

  const onboarding = await prisma.investorOnboarding.findFirst({
    where: { investorId: investor.id },
    orderBy: { createdAt: "desc" },
    select: { status: true },
  });

  if (onboarding?.status !== "APPROVED") {
    return (
      <main className="space-y-4 p-8 text-white">
        <h1 className="text-4xl font-bold">Document Center</h1>
        <p className="text-slate-400">
          Investor documents are available after onboarding approval.
        </p>
      </main>
    );
  }

  const approvals = await prisma.documentApproval.findMany({
    where: { investorId: investor.id },
    orderBy: { createdAt: "desc" },
    take: 100,
    select: {
      id: true,
      status: true,
      notes: true,
      createdAt: true,
      document: {
        select: {
          id: true,
          type: true,
          createdAt: true,
        },
      },
    },
  });

  return (
    <main className="space-y-8 p-8 text-white">
      <header>
        <h1 className="text-4xl font-bold">Document Center</h1>
        <p className="mt-2 text-lg text-slate-300">
          Review documents associated with your investor account and their approval status.
        </p>
      </header>

      <section className="grid gap-5 sm:grid-cols-2">
        <article className="rounded-xl border border-slate-700 bg-slate-800/60 p-5">
          <p className="text-sm text-slate-400">Document records</p>
          <p className="mt-2 text-3xl font-bold">{approvals.length}</p>
        </article>
        <article className="rounded-xl border border-slate-700 bg-slate-800/60 p-5">
          <p className="text-sm text-slate-400">Approved documents</p>
          <p className="mt-2 text-3xl font-bold">
            {approvals.filter((item) => item.status.toUpperCase() === "APPROVED").length}
          </p>
        </article>
      </section>

      {approvals.length === 0 ? (
        <p className="rounded-xl border border-slate-700 bg-slate-800/60 p-6 text-slate-400">
          No document approval records are available.
        </p>
      ) : (
        <section className="space-y-4">
          {approvals.map((approval) => (
            <article
              key={approval.id}
              className="rounded-xl border border-slate-700 bg-slate-800/60 p-6"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold">
                    {approval.document.type || "Investor document"}
                  </h2>
                  <p className="mt-1 text-sm text-slate-400">
                    Document added {approval.document.createdAt.toLocaleDateString()}
                  </p>
                </div>
                <span className="rounded-full border border-slate-600 px-3 py-1 text-sm">
                  {approval.status}
                </span>
              </div>
              {approval.notes && (
                <p className="mt-4 text-sm text-slate-300">{approval.notes}</p>
              )}
              <p className="mt-3 text-xs text-slate-500">
                Approval record updated {approval.createdAt.toLocaleString()}
              </p>
            </article>
          ))}
        </section>
      )}
    </main>
  );
}
