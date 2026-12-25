import { auth } from "@/lib/auth";
import { getPrisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { InvestorLiquidityStressChart } from "../_components/InvestorLiquidityStressChart";

export const dynamic = "force-dynamic";

function readFactor(
  factors: unknown,
  key: string
): number | null {
  if (!factors || typeof factors !== "object" || Array.isArray(factors)) {
    return null;
  }

  const value = (factors as Record<string, unknown>)[key];

  return typeof value === "number" && Number.isFinite(value)
    ? value
    : null;
}

export default async function InvestorLiquidityPage() {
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
        <h1 className="text-3xl font-bold">Liquidity</h1>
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
        <h1 className="text-3xl font-bold">Liquidity</h1>
        <p className="text-slate-400">
          Liquidity analytics are available after investor onboarding approval.
        </p>
      </main>
    );
  }

  const analytics =
    await prisma.investorDiversificationAnalytics.findFirst({
      where: { investorId: investor.id },
      orderBy: { createdAt: "desc" },
      select: {
        createdAt: true,
        diversificationScore: true,
        factors: true,
      },
    });

  const factors = analytics?.factors;

  const buckets = [
    { key: "liquidity_0_30", label: "Liquid (0â€“30 days)" },
    { key: "liquidity_30_90", label: "Short-term (30â€“90 days)" },
    { key: "liquidity_90_180", label: "Mid-term (90â€“180 days)" },
    { key: "liquidity_180_plus", label: "Long-term (180+ days)" },
  ];

  const values = buckets.map((bucket) => ({
    ...bucket,
    value: readFactor(factors, bucket.key),
  }));

  const hasCompleteData = values.every(
    (item) => item.value !== null
  );

  const stressData = hasCompleteData
    ? [
        {
          scenario: "Mild Stress",
          liquid: values[0].value! * 0.9,
          shortTerm: values[1].value! * 0.95,
          midTerm: values[2].value! * 1.05,
          longTerm: values[3].value! * 1.1,
        },
        {
          scenario: "Moderate Stress",
          liquid: values[0].value! * 0.75,
          shortTerm: values[1].value! * 0.85,
          midTerm: values[2].value! * 1.15,
          longTerm: values[3].value! * 1.25,
        },
        {
          scenario: "Severe Stress",
          liquid: values[0].value! * 0.5,
          shortTerm: values[1].value! * 0.7,
          midTerm: values[2].value! * 1.3,
          longTerm: values[3].value! * 1.5,
        },
      ]
    : [];

  return (
    <main className="space-y-8 text-white">
      <div>
        <h1 className="text-4xl font-bold">Liquidity</h1>
        <p className="mt-3 text-lg text-slate-300">
          Review recorded portfolio liquidity analytics and illustrative
          stress scenarios.
        </p>
      </div>

      {!analytics || !hasCompleteData ? (
        <section className="rounded-xl border border-slate-700 bg-slate-800/60 p-6">
          <h2 className="text-xl font-semibold">Liquidity data unavailable</h2>
          <p className="mt-2 text-slate-400">
            A complete liquidity breakdown has not yet been recorded for
            your investor portfolio. Stress scenarios are withheld until
            the required analytics are available.
          </p>
        </section>
      ) : (
        <>
          <section className="grid grid-cols-1 gap-5 md:grid-cols-4">
            {values.map((item) => (
              <div
                key={item.key}
                className="rounded-xl border border-slate-700 bg-slate-800/60 p-6"
              >
                <p className="text-sm text-slate-300">{item.label}</p>
                <p className="mt-2 text-3xl font-semibold">
                  {(item.value! * 100).toFixed(1)}%
                </p>
              </div>
            ))}
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold">Illustrative stress scenarios</h2>
            <p className="text-sm text-slate-400">
              These are modeled adjustments to recorded analytics, not
              forecasts, guaranteed liquidity, or withdrawable cash.
            </p>
            <InvestorLiquidityStressChart data={stressData} />
          </section>
        </>
      )}

      <p className="text-xs text-slate-500">
        {analytics
          ? `Analytics last recorded ${analytics.createdAt.toLocaleString()}.`
          : "No liquidity analytics have been recorded."}
      </p>
    </main>
  );
}

