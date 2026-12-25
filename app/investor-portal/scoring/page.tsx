import { auth } from "@/lib/auth";
import { getPrisma } from "@/lib/prisma";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function InvestorScoringPage() {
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
        <h1 className="text-4xl font-bold">Investor Scoring</h1>
        <p className="text-slate-400">No investor profile is linked to this account.</p>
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
        <h1 className="text-4xl font-bold">Investor Scoring</h1>
        <p className="text-slate-400">
          Investor scoring is available after onboarding approval.
        </p>
      </main>
    );
  }

  const [risk, behavior, liquidity] = await Promise.all([
    prisma.investorRiskScore.findFirst({
      where: { investorId: investor.id },
      select: { score: true, factors: true, createdAt: true },
    }),
    prisma.investorBehaviorScore.findFirst({
      where: { investorId: investor.id },
      select: { behaviorScore: true, patterns: true, createdAt: true },
    }),
    prisma.investorLiquidityScore.findFirst({
      where: { investorId: investor.id },
      select: { liquidityScore: true, metrics: true, createdAt: true },
    }),
  ]);

  const displayScore = (value: number | null | undefined) =>
    typeof value === "number" && Number.isFinite(value)
      ? value.toFixed(2)
      : "Not recorded";

  return (
    <main className="space-y-8 p-8 text-white">
      <header>
        <h1 className="text-4xl font-bold">Investor Scoring</h1>
        <p className="mt-2 text-slate-300">
          Scores and supporting data recorded for your investor account.
        </p>
      </header>

      <section className="grid gap-5 md:grid-cols-3">
        <article className="rounded-xl border border-slate-700 bg-slate-800/60 p-6">
          <h2 className="font-semibold">Risk Score</h2>
          <p className="mt-3 text-3xl font-bold">{displayScore(risk?.score)}</p>
          <p className="mt-2 text-xs text-slate-400">
            {risk?.createdAt ? `Updated ${risk.createdAt.toLocaleString()}` : "No score record"}
          </p>
          {risk?.factors != null && (
            <pre className="mt-4 overflow-auto rounded-lg bg-slate-900/70 p-3 text-xs text-slate-300">
              {JSON.stringify(risk.factors, null, 2)}
            </pre>
          )}
        </article>

        <article className="rounded-xl border border-slate-700 bg-slate-800/60 p-6">
          <h2 className="font-semibold">Behavior Score</h2>
          <p className="mt-3 text-3xl font-bold">
            {displayScore(behavior?.behaviorScore)}
          </p>
          <p className="mt-2 text-xs text-slate-400">
            {behavior?.createdAt ? `Updated ${behavior.createdAt.toLocaleString()}` : "No score record"}
          </p>
          {behavior?.patterns != null && (
            <pre className="mt-4 overflow-auto rounded-lg bg-slate-900/70 p-3 text-xs text-slate-300">
              {JSON.stringify(behavior.patterns, null, 2)}
            </pre>
          )}
        </article>

        <article className="rounded-xl border border-slate-700 bg-slate-800/60 p-6">
          <h2 className="font-semibold">Liquidity Score</h2>
          <p className="mt-3 text-3xl font-bold">
            {displayScore(liquidity?.liquidityScore)}
          </p>
          <p className="mt-2 text-xs text-slate-400">
            {liquidity?.createdAt ? `Updated ${liquidity.createdAt.toLocaleString()}` : "No score record"}
          </p>
          {liquidity?.metrics != null && (
            <pre className="mt-4 overflow-auto rounded-lg bg-slate-900/70 p-3 text-xs text-slate-300">
              {JSON.stringify(liquidity.metrics, null, 2)}
            </pre>
          )}
        </article>
      </section>
    </main>
  );
}
