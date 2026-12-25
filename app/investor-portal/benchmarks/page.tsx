import { auth } from "@/lib/auth";
import { getPrisma } from "@/lib/prisma";
import { redirect } from "next/navigation";

export default async function InvestorBenchmarkPage() {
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
    return <main className="p-8 text-white"><h1 className="text-4xl font-bold">Benchmark Comparison</h1><p className="mt-3 text-slate-400">Available after investor onboarding approval.</p></main>;
  }

  const investments = await prisma.investment.findMany({
    where: { investorId: investor.id },
    select: { amount: true },
  });

  const principal = investments.reduce((sum, item) => sum + item.amount, 0);

  return (
    <main className="space-y-8 p-8 text-white">
      <header>
        <h1 className="text-4xl font-bold">Benchmark Comparison</h1>
        <p className="mt-2 text-lg text-slate-300">
          Benchmark reporting is awaiting verified portfolio and market return data.
        </p>
      </header>

      <section className="rounded-xl border border-slate-700 bg-slate-800/60 p-6">
        <p className="text-sm text-slate-400">Recorded invested principal</p>
        <p className="mt-2 text-3xl font-semibold">
          {principal.toLocaleString("en-US", { style: "currency", currency: "USD" })}
        </p>
        <p className="mt-3 text-sm text-slate-400">
          Principal is not a performance return and cannot be directly compared with the S&P 500, REIT, or bond index returns.
        </p>
      </section>

      <section className="rounded-xl border border-slate-700 bg-slate-800/60 p-6">
        <h2 className="text-xl font-semibold">Benchmark data status</h2>
        <p className="mt-2 text-slate-300">
          No investor-specific benchmark snapshot source is currently available in the database schema. This page will not display fabricated market comparisons.
        </p>
      </section>
    </main>
  );
}
