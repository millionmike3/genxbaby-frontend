import { getPrisma } from "@/lib/prisma";
import Link from "next/link";

export const dynamic = "force-dynamic";

function money(value: number) {
  return `$${value.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
}

export default async function InvestorPerformancePage() {
  const prisma = await getPrisma();

  const investors = await prisma.investor.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      email: true,
    },
  });

  const records = await Promise.all(
    investors.map(async (investor) => {
      const [commitments, investments, allocationRecords, risk, behavior] =
        await Promise.all([
          prisma.commitment.findMany({
            where: { investorId: investor.id },
            select: { amount: true },
          }),
          prisma.investment.findMany({
            where: { investorId: investor.id },
            select: { amount: true },
          }),
          prisma.investorAllocationDynamics.findMany({
            where: { investorId: investor.id },
            select: { id: true },
          }),
          prisma.investorRiskScore.findUnique({
            where: { investorId: investor.id },
            select: { score: true },
          }),
          prisma.investorBehaviorScore.findUnique({
            where: { investorId: investor.id },
            select: { behaviorScore: true },
          }),
        ]);

      return {
        ...investor,
        committed: commitments.reduce((sum, item) => sum + item.amount, 0),
        deployed: investments.reduce((sum, item) => sum + item.amount, 0),
        investmentCount: investments.length,
        allocationRecordCount: allocationRecords.length,
        riskScore: risk?.score ?? null,
        behaviorScore: behavior?.behaviorScore ?? null,
      };
    })
  );

  return (
    <main className="min-h-screen bg-slate-950 text-white p-6 space-y-12">
      <header>
        <h1 className="text-3xl font-bold text-[#3CF46B] mb-2">
          Investor Performance and Risk Dashboard
        </h1>
        <p className="text-sm text-slate-400">
          Actual commitments, invested principal, and investor-specific scoring records.
          Invested principal is not a market valuation or realized return.
        </p>
      </header>

      <section>
        <h2 className="text-xl font-semibold mb-4">Investor Portfolio Overview</h2>
        <div className="bg-neutral-900 border border-neutral-700 rounded-xl overflow-hidden">
          <div className="grid grid-cols-6 gap-3 px-4 py-3 text-xs font-semibold text-slate-300 border-b border-neutral-700">
            <span>Investor</span>
            <span>Committed</span>
            <span>Invested</span>
            <span>Investments</span>
            <span>Risk / Behavior</span>
            <span>Actions</span>
          </div>

          {records.length === 0 && (
            <p className="p-4 text-sm text-slate-400">No investors found.</p>
          )}

          {records.map((inv) => (
            <div
              key={inv.id}
              className="grid grid-cols-6 gap-3 px-4 py-4 text-xs border-b border-neutral-800"
            >
              <div className="flex flex-col">
                <span className="text-slate-100">{inv.name}</span>
                <span className="text-slate-500">{inv.email ?? "—"}</span>
              </div>
              <div>{money(inv.committed)}</div>
              <div>{money(inv.deployed)}</div>
              <div>{inv.investmentCount}</div>
              <div className="flex flex-col gap-1">
                <span>Risk: {inv.riskScore ?? "—"}</span>
                <span>Behavior: {inv.behaviorScore ?? "—"}</span>
                <span className="text-slate-500">
                  Allocation analytics: {inv.allocationRecordCount}
                </span>
              </div>
              <div className="flex flex-col gap-2">
                <Link
                  href={`/admin/investors/${inv.id}`}
                  className="px-3 py-1 bg-neutral-700 rounded-md text-center hover:bg-neutral-600"
                >
                  View Investor
                </Link>
                <Link
                  href={`/admin/investors/${inv.id}/allocate`}
                  className="px-3 py-1 bg-[#3CF46B] text-black rounded-md text-center hover:bg-[#32d05f]"
                >
                  View Allocation
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
