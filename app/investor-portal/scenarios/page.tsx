import { auth } from "@/lib/auth";
import { getPrisma } from "@/lib/prisma";
import { redirect } from "next/navigation";

export default async function InvestorScenariosPage() {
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
    return <main className="p-8 text-white"><h1 className="text-4xl font-bold">Scenario Analysis</h1><p className="mt-3 text-slate-400">Available after investor onboarding approval.</p></main>;
  }

  const [investments, risk] = await Promise.all([
    prisma.investment.findMany({
      where: { investorId: investor.id },
      select: { amount: true },
    }),
    prisma.investorRiskScore.findFirst({
      where: { investorId: investor.id },
      select: { score: true },
    }),
  ]);

  const principal = investments.reduce((sum, item) => sum + item.amount, 0);
  const rawRisk = risk?.score;
  const riskFactor =
    typeof rawRisk === "number" && Number.isFinite(rawRisk) && rawRisk >= 0 && rawRisk <= 1
      ? rawRisk
      : null;

  const scenarios = [
    { name: "Rate Shock", description: "Illustrative adverse sensitivity assumption.", impact: -0.15 },
    { name: "Recession", description: "Illustrative adverse sensitivity assumption.", impact: -0.25 },
    { name: "Liquidity Crunch", description: "Illustrative adverse sensitivity assumption.", impact: -0.20 },
    { name: "Positive Market", description: "Illustrative favorable sensitivity assumption.", impact: 0.18 },
  ];

  return (
    <main className="space-y-8 p-8 text-white">
      <header>
        <h1 className="text-4xl font-bold">Scenario Analysis</h1>
        <p className="mt-2 text-lg text-slate-300">
          Hypothetical sensitivity illustrations based on recorded invested principal.
        </p>
      </header>

      <section className="rounded-xl border border-slate-700 bg-slate-800/60 p-6">
        <p className="text-sm text-slate-400">Recorded invested principal</p>
        <p className="mt-2 text-3xl font-semibold">
          {principal.toLocaleString("en-US", { style: "currency", currency: "USD" })}
        </p>
        <p className="mt-2 text-xs text-slate-500">
          Principal is not current equity or market value.
        </p>
      </section>

      {riskFactor === null && (
        <p className="text-sm text-amber-300">
          No normalized 0–1 risk score is available. Scenarios below use fixed illustrative assumptions and are not risk-adjusted.
        </p>
      )}

      <section className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {scenarios.map((scenario) => {
          const impact = riskFactor === null
            ? scenario.impact
            : scenario.impact * (scenario.impact < 0 ? riskFactor : 1 - riskFactor);
          const projected = principal * (1 + impact);

          return (
            <article key={scenario.name} className="space-y-3 rounded-xl border border-slate-700 bg-slate-800/60 p-6">
              <h2 className="text-xl font-semibold">{scenario.name}</h2>
              <p className="text-sm text-slate-300">{scenario.description}</p>
              <p className="text-sm text-slate-300">
                <strong>Illustrative impact:</strong> {(impact * 100).toFixed(1)}%
              </p>
              <p className="text-sm text-slate-300">
                <strong>Illustrative principal equivalent:</strong>{" "}
                {projected.toLocaleString("en-US", { style: "currency", currency: "USD" })}
              </p>
            </article>
          );
        })}
      </section>

      <p className="rounded-xl border border-slate-700 bg-slate-800/60 p-6 text-sm text-slate-400">
        These are hypothetical calculations using assumed percentage changes. They are not forecasts, valuations, investment advice, or guarantees of actual portfolio performance.
      </p>
    </main>
  );
}
