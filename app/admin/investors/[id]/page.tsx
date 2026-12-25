import Link from "next/link";
import { getPrisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ id: string }>;
};

function money(value: number) {
  return `$${value.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
}

export default async function InvestorDetailPage({ params }: PageProps) {
  const { id } = await params;
  const prisma = await getPrisma();

  const investor = await prisma.investor.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      userId: true,
      createdAt: true,
    },
  });

  if (!investor) {
    return (
      <main className="min-h-screen bg-slate-950 text-white p-6">
        <h1 className="text-2xl font-bold text-red-500">Investor not found</h1>
      </main>
    );
  }

  const [
    commitments,
    investments,
    fundingRequests,
    pricingSheet,
    allocationDynamics,
    riskScore,
    behaviorScore,
    liquidityScore,
    onboarding,
  ] = await Promise.all([
    prisma.commitment.findMany({
      where: { investorId: id },
      orderBy: { createdAt: "desc" },
    }),
    prisma.investment.findMany({
      where: { investorId: id },
      orderBy: { createdAt: "desc" },
      include: { deal: { select: { id: true, name: true } } },
    }),
    prisma.fundingRequest.findMany({
      where: { investorId: id },
      orderBy: { createdAt: "desc" },
    }),
    prisma.investorPricingSheet.findUnique({
      where: { investorId: id },
    }),
    prisma.investorAllocationDynamics.findMany({
      where: { investorId: id },
      orderBy: { createdAt: "desc" },
    }),
    prisma.investorRiskScore.findUnique({
      where: { investorId: id },
    }),
    prisma.investorBehaviorScore.findUnique({
      where: { investorId: id },
    }),
    prisma.investorLiquidityScore.findUnique({
      where: { investorId: id },
    }),
    prisma.investorOnboarding.findFirst({
      where: { investorId: id },
      orderBy: { createdAt: "desc" },
      select: { status: true, createdAt: true, notes: true },
    }),
  ]);

  const committed = commitments.reduce((sum, item) => sum + item.amount, 0);
  const deployed = investments.reduce((sum, item) => sum + item.amount, 0);

  return (
    <main className="min-h-screen bg-slate-950 text-white p-6 space-y-10">
      <header>
        <h1 className="text-3xl font-bold text-[#3CF46B] mb-2">
          Investor: {investor.name}
        </h1>
        <p className="text-sm text-slate-400">
          Investor profile, capital commitments, investments, funding requests,
          pricing, and investor analytics.
        </p>
      </header>

      <section>
        <h2 className="text-xl font-semibold mb-4">Profile and Capital</h2>
        <div className="bg-neutral-900 border border-neutral-700 rounded-xl p-6 space-y-3">
          <p><strong>Name:</strong> {investor.name}</p>
          <p><strong>Email:</strong> {investor.email ?? "—"}</p>
          <p><strong>Phone:</strong> {investor.phone ?? "—"}</p>
          <p><strong>Onboarding:</strong> {onboarding?.status ?? "Not submitted"}</p>
          <p><strong>Committed:</strong> {money(committed)}</p>
          <p><strong>Invested principal:</strong> {money(deployed)}</p>
          <p><strong>Investment count:</strong> {investments.length}</p>
          <p><strong>Created:</strong> {investor.createdAt.toLocaleString()}</p>
        </div>
      </section>

      <section className="border border-slate-800 rounded-xl p-6 bg-slate-900/70">
        <h2 className="text-xl font-semibold mb-4">Investor Risk and Scoring</h2>
        <div className="space-y-2 text-sm text-slate-200">
          <p><strong>Risk score:</strong> {riskScore?.score ?? "Not available"}</p>
          <p><strong>Behavior score:</strong> {behaviorScore?.behaviorScore ?? "Not available"}</p>
          <p><strong>Liquidity score:</strong> {liquidityScore?.liquidityScore ?? "Not available"}</p>
          <p className="text-slate-400">
            These are investor-specific scoring records. Missing scores are not inferred.
          </p>
        </div>
      </section>

      <section>
        <h2 className="text-xl font-semibold mb-4">Funding Requests</h2>
        <div className="space-y-4">
          {fundingRequests.length === 0 && (
            <p className="text-sm text-slate-400">No funding requests found.</p>
          )}
          {fundingRequests.map((req) => (
            <div key={req.id} className="bg-slate-800/60 p-5 rounded-xl border border-slate-700">
              <h3 className="text-lg font-semibold">{req.type}</h3>
              <p><strong>Amount:</strong> {money(req.amount)}</p>
              <p><strong>Status:</strong> {req.status}</p>
              <p className="text-slate-500 text-sm">{req.createdAt.toLocaleString()}</p>
              {req.status === "PENDING" && (
                <div className="flex gap-3 mt-4">
                  <form action="/api/admin/funding/approve" method="POST">
                    <input type="hidden" name="id" value={req.id} />
                    <button className="px-4 py-2 bg-green-600 text-white rounded-lg">Approve</button>
                  </form>
                  <form action="/api/admin/funding/reject" method="POST">
                    <input type="hidden" name="id" value={req.id} />
                    <button className="px-4 py-2 bg-red-600 text-white rounded-lg">Reject</button>
                  </form>
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="text-xl font-semibold mb-4">Pricing Sheet</h2>
        {!pricingSheet ? (
          <p className="text-sm text-slate-400">No investor pricing sheet found.</p>
        ) : (
          <div className="bg-neutral-900 border border-neutral-700 rounded-xl p-6 space-y-2">
            <p><strong>Program:</strong> {pricingSheet.programName ?? "—"}</p>
            <p><strong>Base rate:</strong> {pricingSheet.baseRate ?? "—"}</p>
            <p><strong>Effective:</strong> {pricingSheet.effectiveAt?.toLocaleString() ?? "—"}</p>
            <Link href={`/admin/pricing/sheets/${pricingSheet.id}`} className="text-blue-400 hover:underline">
              View pricing sheet
            </Link>
          </div>
        )}
      </section>

      <section>
        <h2 className="text-xl font-semibold mb-4">Investments</h2>
        {investments.length === 0 && (
          <p className="text-sm text-slate-400">No investments found.</p>
        )}
        <div className="space-y-4">
          {investments.map((investment) => (
            <div key={investment.id} className="bg-neutral-900 border border-neutral-700 rounded-xl p-6">
              <h3 className="text-lg font-semibold">{investment.deal.name}</h3>
              <p><strong>Principal:</strong> {money(investment.amount)}</p>
              <p><strong>Status:</strong> {investment.status}</p>
              <p className="text-slate-500 text-sm">{investment.createdAt.toLocaleString()}</p>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="text-xl font-semibold mb-4">Allocation Analytics</h2>
        {allocationDynamics.length === 0 && (
          <p className="text-sm text-slate-400">No allocation analytics records found.</p>
        )}
        {allocationDynamics.map((record) => (
          <div key={record.id} className="bg-neutral-900 border border-neutral-700 rounded-xl p-6 mb-4">
            <p className="text-slate-400 text-sm">{record.createdAt.toLocaleString()}</p>
            <pre className="text-xs text-slate-300 whitespace-pre-wrap mt-3">
              {JSON.stringify({ allocation: record.allocation, dynamics: record.dynamics }, null, 2)}
            </pre>
          </div>
        ))}
      </section>
    </main>
  );
}
