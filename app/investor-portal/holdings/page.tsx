import { auth } from "@/lib/auth";
import { getPrisma } from "@/lib/db/prisma";
import { InvestorHoldingsTreeMap } from "../_components/InvestorHoldingsTreeMap";

export default async function InvestorHoldingsPage() {
  const session = await auth();

  if (!session || session.role !== "INVESTOR") {
    return <div className="p-8 text-white">Investor access required.</div>;
  }

  const prisma = await getPrisma();

  const investor = await prisma.investor.findFirst({
    where: { userId: session.userId },
    select: { id: true },
  });

  if (!investor) {
    return <div className="p-8 text-white">Complete investor onboarding to access your holdings.</div>;
  }

  const onboarding = await prisma.investorOnboarding.findFirst({
    where: { investorId: investor.id },
    orderBy: { createdAt: "desc" },
    select: { status: true },
  });

  if (onboarding?.status !== "APPROVED") {
    return <div className="p-8 text-white">Your investor account must be approved before holdings are available.</div>;
  }

  const investments = await prisma.investment.findMany({
    where: { investorId: investor.id },
    include: { deal: true },
    orderBy: { createdAt: "desc" },
  });

  const treeData = investments.map((investment) => ({
    name: investment.deal.name,
    value: investment.amount,
  }));

  const totalInvested = investments.reduce(
    (total, investment) => total + investment.amount,
    0
  );

  return (
    <div className="space-y-10 text-white">
      <div>
        <h1 className="text-4xl font-bold mb-4">Holdings</h1>
        <p className="text-slate-300 text-lg">
          Your recorded investment positions and allocation breakdown.
        </p>
        <p className="text-2xl font-semibold mt-4">
          Total invested: ${totalInvested.toLocaleString()}
        </p>
      </div>

      <InvestorHoldingsTreeMap data={treeData} />

      <div className="space-y-6">
        {investments.length === 0 ? (
          <p className="text-slate-400">No investment positions found.</p>
        ) : (
          investments.map((investment) => (
            <div
              key={investment.id}
              className="bg-slate-800/60 p-6 rounded-xl border border-slate-700"
            >
              <h2 className="text-xl font-semibold">
                {investment.deal.name}
              </h2>
              {investment.deal.summary && (
                <p className="text-slate-400 mt-2">
                  {investment.deal.summary}
                </p>
              )}
              <p className="text-slate-300 mt-3">
                <strong>Invested:</strong>{" "}
                ${investment.amount.toLocaleString()}
              </p>
              <p className="text-slate-300">
                <strong>Status:</strong> {investment.status}
              </p>
              <p className="text-slate-400 text-sm">
                Recorded: {investment.createdAt.toLocaleDateString()}
              </p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
