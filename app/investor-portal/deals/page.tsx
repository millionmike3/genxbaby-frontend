import { auth } from "@/lib/auth";
import { getPrisma } from "@/lib/prisma";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function InvestorDealsPage() {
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
      <div className="p-8 text-white">
        <h1 className="text-3xl font-bold">Deals</h1>
        <p className="mt-3 text-slate-400">
          Your investor profile could not be found.
        </p>
      </div>
    );
  }

  const latestOnboarding = await prisma.investorOnboarding.findFirst({
    where: { investorId: investor.id },
    orderBy: { createdAt: "desc" },
    select: { status: true },
  });

  if (latestOnboarding?.status !== "APPROVED") {
    return (
      <div className="p-8 text-white">
        <h1 className="text-3xl font-bold">Deals</h1>
        <p className="mt-3 text-slate-400">
          Deal access is available after your investor onboarding is approved.
        </p>
      </div>
    );
  }

  const deals = await prisma.deal.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      investments: {
        where: { investorId: investor.id },
        select: {
          id: true,
          amount: true,
          status: true,
        },
      },
    },
  });

  return (
    <div className="space-y-8 text-white">
      <div>
        <h1 className="text-4xl font-bold">Deals</h1>
        <p className="mt-3 text-slate-300">
          Review deal listings and your recorded investment participation.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-slate-700 bg-slate-800/60 p-5">
          <p className="text-sm text-slate-400">Deal listings</p>
          <p className="mt-2 text-3xl font-bold">{deals.length}</p>
        </div>
        <div className="rounded-xl border border-slate-700 bg-slate-800/60 p-5">
          <p className="text-sm text-slate-400">Deals you have invested in</p>
          <p className="mt-2 text-3xl font-bold">
            {deals.filter((deal) => deal.investments.length > 0).length}
          </p>
        </div>
      </div>

      {deals.length === 0 ? (
        <div className="rounded-xl border border-slate-700 bg-slate-800/60 p-8">
          <p className="text-slate-300">No deal listings are available.</p>
        </div>
      ) : (
        <div className="space-y-5">
          {deals.map((deal) => {
            const invested = deal.investments.reduce(
              (total, investment) => total + investment.amount,
              0
            );

            return (
              <article
                key={deal.id}
                className="rounded-xl border border-slate-700 bg-slate-800/60 p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-semibold">{deal.name}</h2>
                    <p className="mt-2 text-slate-400">
                      {deal.summary || "No deal summary has been provided."}
                    </p>
                  </div>
                  <span className="rounded-full border border-slate-600 px-3 py-1 text-sm text-slate-300">
                    {deal.investments.length > 0
                      ? "Investment recorded"
                      : "No investment recorded"}
                  </span>
                </div>

                <div className="mt-6 grid gap-4 sm:grid-cols-3">
                  <div>
                    <p className="text-sm text-slate-400">Your recorded investment</p>
                    <p className="mt-1 text-lg font-semibold">
                      {invested.toLocaleString("en-US", {
                        style: "currency",
                        currency: "USD",
                      })}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-slate-400">Investment records</p>
                    <p className="mt-1 text-lg font-semibold">
                      {deal.investments.length}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-slate-400">Listed</p>
                    <p className="mt-1 text-lg font-semibold">
                      {new Date(deal.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

