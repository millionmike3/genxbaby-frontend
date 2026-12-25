import { auth } from "@/lib/auth";
import { getPrisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { InvestorCashflowChart } from "../_components/InvestorCharts";

export const dynamic = "force-dynamic";

export default async function InvestorCashflowPage() {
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
        <h1 className="text-3xl font-bold">Cashflow</h1>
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
        <h1 className="text-3xl font-bold">Cashflow</h1>
        <p className="text-slate-400">
          Cashflow records are available after investor onboarding approval.
        </p>
      </main>
    );
  }

  const [flows, fundingRequests] = await Promise.all([
    prisma.investorCapitalFlow.findMany({
      where: { investorId: investor.id },
      orderBy: { createdAt: "desc" },
      take: 100,
      select: {
        id: true,
        createdAt: true,
        flowAmount: true,
        flowType: true,
      },
    }),
    prisma.fundingRequest.findMany({
      where: { investorId: investor.id },
      orderBy: { createdAt: "desc" },
      take: 100,
      select: {
        id: true,
        createdAt: true,
        amount: true,
        type: true,
        status: true,
      },
    }),
  ]);

  const chartData = flows
    .slice()
    .reverse()
    .filter(
      (flow) =>
        typeof flow.flowAmount === "number" &&
        Number.isFinite(flow.flowAmount)
    )
    .map((flow) => ({
      label: flow.createdAt.toLocaleDateString(),
      amount: flow.flowAmount!,
    }));

  const formatMoney = (amount: number) =>
    amount.toLocaleString("en-US", {
      style: "currency",
      currency: "USD",
    });

  return (
    <main className="space-y-8 text-white">
      <div>
        <h1 className="text-4xl font-bold">Cashflow</h1>
        <p className="mt-3 text-lg text-slate-300">
          Review recorded capital flows and submitted funding requests.
        </p>
      </div>

      <section className="grid gap-5 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-700 bg-slate-800/60 p-6">
          <p className="text-sm text-slate-400">Recorded capital flows</p>
          <p className="mt-2 text-3xl font-semibold">{flows.length}</p>
        </div>
        <div className="rounded-xl border border-slate-700 bg-slate-800/60 p-6">
          <p className="text-sm text-slate-400">Funding requests</p>
          <p className="mt-2 text-3xl font-semibold">
            {fundingRequests.length}
          </p>
        </div>
        <div className="rounded-xl border border-slate-700 bg-slate-800/60 p-6">
          <p className="text-sm text-slate-400">Pending requests</p>
          <p className="mt-2 text-3xl font-semibold">
            {fundingRequests.filter(
              (request) => request.status.toUpperCase() === "PENDING"
            ).length}
          </p>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Recorded capital flow history</h2>
        {chartData.length > 0 ? (
          <InvestorCashflowChart data={chartData} />
        ) : (
          <div className="rounded-xl border border-slate-700 bg-slate-800/60 p-6 text-slate-400">
            No recorded capital flows are available yet.
          </div>
        )}
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold">Capital flow records</h2>
        {flows.length === 0 ? (
          <p className="text-slate-400">No capital flow records found.</p>
        ) : (
          flows.map((flow) => (
            <article
              key={flow.id}
              className="rounded-xl border border-slate-700 bg-slate-800/60 p-6"
            >
              <h3 className="text-lg font-semibold">
                {flow.flowType || "Unspecified capital flow"}
              </h3>
              <p className="mt-2 text-2xl font-bold">
                {flow.flowAmount === null
                  ? "Amount not recorded"
                  : formatMoney(flow.flowAmount)}
              </p>
              <p className="mt-2 text-sm text-slate-400">
                {flow.createdAt.toLocaleString()}
              </p>
            </article>
          ))
        )}
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold">Funding requests</h2>
        <p className="text-sm text-slate-400">
          Requests are not completed transfers or confirmed distributions.
        </p>
        {fundingRequests.length === 0 ? (
          <p className="text-slate-400">No funding requests found.</p>
        ) : (
          fundingRequests.map((request) => (
            <article
              key={request.id}
              className="rounded-xl border border-slate-700 bg-slate-800/60 p-6"
            >
              <div className="flex flex-wrap justify-between gap-3">
                <h3 className="font-semibold">
                  {request.type === "CONTRIBUTION"
                    ? "Contribution request"
                    : request.type === "WITHDRAWAL"
                      ? "Withdrawal request"
                      : request.type}
                </h3>
                <span className="text-sm text-slate-300">
                  {request.status}
                </span>
              </div>
              <p className="mt-2 text-2xl font-bold">
                {formatMoney(request.amount)}
              </p>
              <p className="mt-2 text-sm text-slate-400">
                {request.createdAt.toLocaleString()}
              </p>
            </article>
          ))
        )}
      </section>
    </main>
  );
}

