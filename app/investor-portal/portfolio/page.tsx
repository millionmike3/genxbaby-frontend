import { auth } from "@/lib/auth";
import { getPrisma } from "@/lib/db/prisma";

const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

export default async function InvestorPortfolioPage() {
  const session = await auth();

  if (!session || session.role !== "INVESTOR") {
    return (
      <div className="p-8 text-slate-300">
        Investor access is required.
      </div>
    );
  }

  const prisma = await getPrisma();

  const investor = await prisma.investor.findFirst({
    where: { userId: session.userId },
    select: { id: true },
  });

  if (!investor) {
    return (
      <div className="p-8 text-slate-300">
        Investor profile not found.
      </div>
    );
  }

  const onboarding = await prisma.investorOnboarding.findFirst({
    where: { investorId: investor.id },
    orderBy: { createdAt: "desc" },
    select: { status: true },
  });

  if (onboarding?.status !== "APPROVED") {
    return (
      <div className="p-8 text-slate-300">
        Portfolio access is available after investor onboarding approval.
      </div>
    );
  }

  const investments = await prisma.investment.findMany({
    where: { investorId: investor.id },
    include: { deal: true },
    orderBy: { createdAt: "desc" },
  });

  const totalInvested = investments.reduce(
    (total, investment) => total + investment.amount,
    0
  );

  return (
    <div className="space-y-10 text-white">
      <div>
        <h1 className="text-4xl font-bold mb-4">Portfolio</h1>
        <p className="text-slate-300 text-lg">
          Review your active and historical investments.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-slate-800/60 p-6 rounded-xl border border-slate-700">
          <p className="text-slate-400 text-sm">Total Invested</p>
          <p className="text-3xl font-bold mt-2">
            {currency.format(totalInvested)}
          </p>
        </div>

        <div className="bg-slate-800/60 p-6 rounded-xl border border-slate-700">
          <p className="text-slate-400 text-sm">Investment Positions</p>
          <p className="text-3xl font-bold mt-2">
            {investments.length}
          </p>
        </div>
      </div>

      <section className="space-y-6">
        <h2 className="text-2xl font-semibold">Investment Positions</h2>

        {investments.length === 0 ? (
          <p className="text-slate-400">No investments found.</p>
        ) : (
          investments.map((investment) => (
            <div
              key={investment.id}
              className="bg-slate-800/60 p-6 rounded-xl border border-slate-700"
            >
              <h3 className="text-xl font-semibold">
                {investment.deal.name}
              </h3>

              {investment.deal.summary && (
                <p className="text-slate-400 mt-2">
                  {investment.deal.summary}
                </p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-5">
                <div>
                  <p className="text-slate-400 text-sm">Invested</p>
                  <p className="font-semibold">
                    {currency.format(investment.amount)}
                  </p>
                </div>

                <div>
                  <p className="text-slate-400 text-sm">Status</p>
                  <p className="font-semibold">{investment.status}</p>
                </div>

                <div>
                  <p className="text-slate-400 text-sm">Investment Date</p>
                  <p className="font-semibold">
                    {investment.createdAt.toLocaleDateString()}
                  </p>
                </div>
              </div>
            </div>
          ))
        )}
      </section>
    </div>
  );
}
