import { auth } from "@/lib/auth";
import { getPrisma } from "@/lib/prisma";
import { redirect } from "next/navigation";

function numericEntries(value: unknown): Array<[string, number]> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return [];
  return Object.entries(value as Record<string, unknown>).filter(
    (entry): entry is [string, number] =>
      typeof entry[1] === "number" && Number.isFinite(entry[1])
  );
}

export default async function InvestorRecommendationsPage() {
  const session = await auth();
  if (!session || session.role !== "INVESTOR" || !session.userId) redirect("/login");

  const prisma = await getPrisma();
  const investor = await prisma.investor.findFirst({
    where: { userId: session.userId },
    select: { id: true },
  });

  if (!investor) redirect("/login");

  const onboarding = await prisma.investorOnboarding.findFirst({
    where: { investorId: investor.id },
    orderBy: { createdAt: "desc" },
    select: { status: true },
  });

  if (onboarding?.status !== "APPROVED") {
    return <main className="p-8 text-white"><h1 className="text-4xl font-bold">Portfolio Insights</h1><p className="mt-3 text-slate-400">Available after investor onboarding approval.</p></main>;
  }

  const [risk, diversification, allocation] = await Promise.all([
    prisma.investorRiskScore.findFirst({
      where: { investorId: investor.id },
      select: { score: true, factors: true },
    }),
    prisma.investorDiversificationAnalytics.findFirst({
      where: { investorId: investor.id },
      orderBy: { createdAt: "desc" },
      select: { diversificationScore: true, factors: true, createdAt: true },
    }),
    prisma.investorAllocationDynamics.findFirst({
      where: { investorId: investor.id },
      orderBy: { createdAt: "desc" },
      select: { allocation: true, createdAt: true },
    }),
  ]);

  const riskFactors = numericEntries(risk?.factors);
  const diversificationFactors = numericEntries(diversification?.factors);
  const allocationEntries = numericEntries(allocation?.allocation);

  const observations: string[] = [];

  if (allocationEntries.length > 0) {
    const total = allocationEntries.reduce((sum, [, value]) => sum + Math.max(value, 0), 0);
    if (total > 0) {
      const [largestLabel, largestValue] = [...allocationEntries].sort((a, b) => b[1] - a[1])[0];
      observations.push(
        `Largest recorded allocation category: ${largestLabel} (${((Math.max(largestValue, 0) / total) * 100).toFixed(1)}% of the positive numeric allocation values).`
      );
    }
  }

  if (riskFactors.length > 0) {
    observations.push(`The risk record contains ${riskFactors.length} numeric factor${riskFactors.length === 1 ? "" : "s"}.`);
  }

  if (diversificationFactors.length > 0) {
    observations.push(`The diversification record contains ${diversificationFactors.length} numeric factor${diversificationFactors.length === 1 ? "" : "s"}.`);
  }

  return (
    <main className="space-y-8 p-8 text-white">
      <header>
        <h1 className="text-4xl font-bold">Portfolio Insights</h1>
        <p className="mt-2 text-lg text-slate-300">
          Observations from your recorded investor analytics.
        </p>
      </header>

      <section className="grid gap-5 md:grid-cols-2">
        <article className="rounded-xl border border-slate-700 bg-slate-800/60 p-5">
          <p className="text-sm text-slate-400">Risk score</p>
          <p className="mt-2 text-3xl font-semibold">
            {typeof risk?.score === "number" ? risk.score.toFixed(2) : "Not recorded"}
          </p>
        </article>
        <article className="rounded-xl border border-slate-700 bg-slate-800/60 p-5">
          <p className="text-sm text-slate-400">Diversification score</p>
          <p className="mt-2 text-3xl font-semibold">
            {typeof diversification?.diversificationScore === "number"
              ? diversification.diversificationScore.toFixed(2)
              : "Not recorded"}
          </p>
        </article>
      </section>

      <section className="space-y-4">
        <h2 className="text-2xl font-semibold">Recorded observations</h2>
        {observations.length === 0 ? (
          <p className="rounded-xl border border-slate-700 bg-slate-800/60 p-6 text-slate-400">
            No numeric risk, allocation, or diversification observations are currently recorded.
          </p>
        ) : observations.map((item, index) => (
          <article key={index} className="rounded-xl border border-slate-700 bg-slate-800/60 p-5">
            <p className="text-slate-200">{item}</p>
          </article>
        ))}
      </section>

      <p className="text-xs text-slate-500">
        These are data observations, not personalized investment recommendations or predictions.
      </p>
    </main>
  );
}
