import { auth } from "@/lib/auth";
import { getPrisma } from "@/lib/db/prisma";
import { InvestorTransactionsTimeline } from "../_components/InvestorTransactionsTimeline";

type TransactionEntry = {
  id: string;
  type: string;
  amount: number;
  status: string;
  createdAt: Date;
};

const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

export default async function InvestorTransactionsPage() {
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
        Transaction history is available after investor onboarding approval.
      </div>
    );
  }

  const [investments, commitments, fundingRequests] = await Promise.all([
    prisma.investment.findMany({
      where: { investorId: investor.id },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
    prisma.commitment.findMany({
      where: { investorId: investor.id },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
    prisma.fundingRequest.findMany({
      where: { investorId: investor.id },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
  ]);

  const transactions: TransactionEntry[] = [
    ...investments.map((item) => ({
      id: `investment-${item.id}`,
      type: "Investment",
      amount: item.amount,
      status: item.status,
      createdAt: item.createdAt,
    })),
    ...commitments.map((item) => ({
      id: `commitment-${item.id}`,
      type: "Commitment",
      amount: item.amount,
      status: item.status,
      createdAt: item.createdAt,
    })),
    ...fundingRequests.map((item) => ({
      id: `funding-${item.id}`,
      type:
        item.type === "CONTRIBUTION"
          ? "Capital Contribution Request"
          : "Withdrawal Request",
      amount: item.amount,
      status: item.status,
      createdAt: item.createdAt,
    })),
  ].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

  const chartData = [...transactions]
    .reverse()
    .map((transaction) => ({
      label: transaction.createdAt.toLocaleDateString(),
      amount:
        transaction.type === "Withdrawal Request"
          ? -transaction.amount
          : transaction.amount,
    }));

  return (
    <div className="space-y-10">
      <div>
        <h1 className="text-4xl font-bold mb-4">Transactions</h1>
        <p className="text-slate-300 text-lg">
          Investment activity, commitments, and funding requests.
        </p>
        <p className="text-slate-400 text-sm mt-2">
          Funding requests are displayed as requests, not completed transfers.
        </p>
      </div>

      {chartData.length > 0 && (
        <InvestorTransactionsTimeline data={chartData} />
      )}

      <section className="space-y-4">
        <h2 className="text-2xl font-semibold">Activity History</h2>

        {transactions.length === 0 ? (
          <div className="bg-slate-800/40 border border-slate-700 rounded-xl p-6">
            <p className="text-slate-400">
              No investment activity or funding requests found.
            </p>
          </div>
        ) : (
          transactions.map((transaction) => (
            <div
              key={transaction.id}
              className="bg-slate-800/60 p-6 rounded-xl border border-slate-700"
            >
              <div className="flex flex-wrap justify-between gap-3">
                <h3 className="text-xl font-semibold">
                  {transaction.type}
                </h3>
                <span className="text-sm text-slate-300">
                  {transaction.status}
                </span>
              </div>

              <p className="text-3xl font-bold mt-2">
                {currency.format(transaction.amount)}
              </p>

              <p className="text-slate-400 text-sm mt-2">
                {transaction.createdAt.toLocaleString()}
              </p>
            </div>
          ))
        )}
      </section>
    </div>
  );
}
