import { auth } from "@/lib/auth";
import { getPrisma } from "@/lib/db/prisma";

export const dynamic = "force-dynamic";

const ACTIVE_LEAD_STATUSES = [
  "NEW",
  "QUALIFYING",
  "QUALIFIED",
  "ASSIGNED",
  "CONTACTED",
  "ENGAGED",
  "APPLICATION_STARTED",
] as const;

export default async function LoanOfficerLeadsPage() {
  const session = await auth();

  if (!session || session.role !== "LOAN_OFFICER") {
    return <main className="min-h-screen bg-slate-950 text-white p-8">Unauthorized</main>;
  }

  const prisma = await getPrisma();

  const officer = await prisma.loanOfficer.findUnique({
    where: { userId: session.userId },
    select: { id: true },
  });

  if (!officer) {
    return <main className="min-h-screen bg-slate-950 text-white p-8">Loan Officer profile not found.</main>;
  }

  const leads = await prisma.leadOpportunity.findMany({
    where: {
      assignedToUserId: session.userId,
      status: { in: [...ACTIVE_LEAD_STATUSES] },
    },
    include: {
      lead: {
        select: { name: true, email: true, phone: true, source: true },
      },
    },
    orderBy: [{ score: "desc" }, { createdAt: "desc" }],
  });

  return (
    <main className="min-h-screen bg-slate-950 text-white p-6 space-y-10">
      <h1 className="text-3xl font-bold text-[#3CF46B]">
        Lead Conversion Dashboard
      </h1>

      <p className="text-slate-300 text-sm">
        Prioritize and follow up on leads assigned to you.
      </p>

      <section className="bg-neutral-900 border border-neutral-700 rounded-xl p-6 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-slate-400">
              <th className="text-left py-2">Name</th>
              <th className="text-left py-2">Contact</th>
              <th className="text-left py-2">Lead Source</th>
              <th className="text-left py-2">Score</th>
              <th className="text-left py-2">Status</th>
              <th className="text-left py-2">Assigned</th>
            </tr>
          </thead>
          <tbody>
            {leads.map((opportunity) => {
              const score = opportunity.score ?? 0;

              return (
                <tr key={opportunity.id} className="border-t border-neutral-800">
                  <td className="py-2">{opportunity.lead.name}</td>
                  <td className="py-2">
                    {opportunity.lead.email || opportunity.lead.phone || "—"}
                  </td>
                  <td className="py-2">{opportunity.lead.source || "—"}</td>
                  <td className="py-2">
                    <span
                      className={
                        score >= 80
                          ? "text-[#3CF46B]"
                          : score >= 50
                            ? "text-yellow-300"
                            : "text-slate-300"
                      }
                    >
                      {opportunity.score ?? "—"}
                    </span>
                  </td>
                  <td className="py-2">{opportunity.status}</td>
                  <td className="py-2">
                    {opportunity.assignedAt
                      ? opportunity.assignedAt.toLocaleDateString()
                      : opportunity.createdAt.toLocaleDateString()}
                  </td>
                </tr>
              );
            })}
            {leads.length === 0 && (
              <tr>
                <td colSpan={6} className="py-6 text-center text-slate-400">
                  No active leads are assigned to you.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </section>
    </main>
  );
}
