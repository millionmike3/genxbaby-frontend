import { auth } from "@/lib/auth";
import { getPrisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { InvestorAllocationPieChart } from "../_components/InvestorCharts";
import { InvestorRiskHeatmap } from "../_components/InvestorRiskHeatmap";
import { InvestorDiversificationRadar } from "../_components/InvestorDiversificationRadar";

function numericEntries(value: unknown): Array<[string, number]> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return [];
  }

  return Object.entries(value as Record<string, unknown>).filter(
    (entry): entry is [string, number] =>
      typeof entry[1] === "number" && Number.isFinite(entry[1])
  );
}

export default async function InvestorIntelligencePage() {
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
        <h1 className="text-4xl font-bold">Portfolio Intelligence</h1>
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
        <h1 className="text-4xl font-bold">Portfolio Intelligence</h1>
        <p className="text-slate-400">
          Portfolio intelligence is available after investor onboarding approval.
        </p>
      </main>
    );
  }

  const [diversification, allocation, risk] = await Promise.all([
    prisma.investorDiversificationAnalytics.findFirst({
      where: { investorId: investor.id },
      orderBy: { createdAt: "desc" },
      select: { factors: true, diversificationScore: true, createdAt: true },
    }),
    prisma.investorAllocationDynamics.findFirst({
      where: { investorId: investor.id },
      orderBy: { createdAt: "desc" },
      select: { allocation: true, dynamics: true, createdAt: true },
    }),
    prisma.investorRiskScore.findFirst({
      where: { investorId: investor.id },
      select: { score: true, factors: true, metadata: true },
    }),
  ]);

  const allocationEntries = numericEntries(allocation?.allocation);
  const factorEntries = numericEntries(diversification?.factors);

  const allocationData = allocationEntries.map(([label, value]) => ({
    label,
    value,
  }));

  const radarData = factorEntries.map(([factor, value]) => ({
    factor,
    value,
  }));

  const heatmapData = factorEntries.map(([factor, value], index) => ({
    factor,
    value,
    index: factorEntries.length > 1 ? index / (factorEntries.length - 1) : 0,
  }));

  return (
    <main className="space-y-8 p-8 text-white">
      <header>
        <h1 className="text-4xl font-bold">Portfolio Intelligence</h1>
        <p className="mt-2 text-lg text-slate-300">
          Review recorded allocation, diversification, and risk analytics.
        </p>
      </header>

      <section className="grid gap-5 md:grid-cols-3">
        <article className="rounded-xl border border-slate-700 bg-slate-800/60 p-5">
          <p className="text-sm text-slate-400">Risk score</p>
          <p className="mt-2 text-3xl font-bold">
            {typeof risk?.score === "number" ? risk.score.toFixed(2) : "Not recorded"}
          </p>
        </article>
        <article className="rounded-xl border border-slate-700 bg-slate-800/60 p-5">
          <p className="text-sm text-slate-400">Diversification score</p>
          <p className="mt-2 text-3xl font-bold">
            {typeof diversification?.diversificationScore === "number"
              ? diversification.diversificationScore.toFixed(2)
              : "Not recorded"}
          </p>
        </article>
        <article className="rounded-xl border border-slate-700 bg-slate-800/60 p-5">
          <p className="text-sm text-slate-400">Allocation categories</p>
          <p className="mt-2 text-3xl font-bold">{allocationData.length}</p>
        </article>
      </section>

      {allocationData.length > 0 ? (
        <InvestorAllocationPieChart data={allocationData} />
      ) : (
        <p className="rounded-xl border border-slate-700 bg-slate-800/60 p-6 text-slate-400">
          No numeric allocation breakdown has been recorded.
        </p>
      )}

      {radarData.length > 0 ? (
        <InvestorDiversificationRadar data={radarData} />
      ) : (
        <p className="rounded-xl border border-slate-700 bg-slate-800/60 p-6 text-slate-400">
          No numeric diversification factors have been recorded.
        </p>
      )}

      {heatmapData.length > 0 ? (
        <InvestorRiskHeatmap data={heatmapData} />
      ) : (
        <p className="rounded-xl border border-slate-700 bg-slate-800/60 p-6 text-slate-400">
          No numeric risk factors have been recorded.
        </p>
      )}

      <p className="text-xs text-slate-500">
        {diversification?.createdAt
          ? `Diversification analytics last recorded ${diversification.createdAt.toLocaleString()}.`
          : "No diversification analytics timestamp is available."}
      </p>
    </main>
  );
}
