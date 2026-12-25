import { auth } from "@/lib/auth";
import { getPrisma } from "@/lib/prisma";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function InvestorEquityPage() {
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
    return <main className="p-8 text-white"><h1 className="text-4xl font-bold">Invested Capital</h1><p className="mt-3 text-slate-400">Available after investor onboarding approval.</p></main>;
  }

  const investments = await prisma.investment.findMany({
    where: { investorId: investor.id },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      amount: true,
      status: true,
      createdAt: true,
      deal: { select: { name: true } },
    },
  });

  const totalPrincipal = investments.reduce(
    (sum, investment) => sum + investment.amount,
    0
  );

  return (
    <main className="space-y-8 p-8 text-white">
      <header>
        <h1 className="text-4xl font-bold">Invested Capital</h1>
        <p className="mt-2 text-lg text-slate-300">
          Your recorded investment principal across deals.
        </p>
      </header>

      <section className="rounded-xl border border-slate-700 bg-slate-800/60 p-6">
        <p className="text-sm text-slate-400">Total recorded principal</p>
        <p className="mt-2 text-3xl font-semibold">
          {totalPrincipal.toLocaleString("en-US", { style: "currency", currency: "USD" })}
        </p>
        <p className="mt-2 text-xs text-slate-500">
          This is recorded investment amount, not current market value, equity, or realized return.
        </p>
      </section>

      <section className="space-y-4">
        <h2 className="text-2xl font-semibold">Investment records</h2>
        {investments.length === 0 ? (
          <p className="rounded-xl border border-slate-700 bg-slate-800/60 p-6 text-slate-400">
            No investment records are available.
          </p>
        ) : investments.map((investment) => (
          <article key={investment.id} className="rounded-xl border border-slate-700 bg-slate-800/60 p-5">
            <div className="flex flex-wrap justify-between gap-3">
              <div>
                <h3 className="font-semibold">{investment.deal.name}</h3>
                <p className="mt-1 text-sm text-slate-400">{investment.createdAt.toLocaleDateString()}</p>
              </div>
              <div className="text-right">
                <p className="font-semibold">
                  {investment.amount.toLocaleString("en-US", { style: "currency", currency: "USD" })}
                </p>
                <p className="text-sm text-slate-400">{investment.status}</p>
              </div>
            </div>
          </article>
        ))}
      </section>
    </main>
  );
}
