import Link from "next/link";
import { getPrisma } from "@/lib/prisma";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function InvestorAllocatePage({ params }: PageProps) {
  const { id } = await params;
  const prisma = await getPrisma();

  const investor = await prisma.investor.findUnique({
    where: { id },
    include: {
      investments: {
        orderBy: { createdAt: "desc" },
        include: {
          deal: {
            select: {
              id: true,
              name: true,
              summary: true,
            },
          },
        },
      },
      commitments: {
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!investor) {
    return (
      <main className="min-h-screen bg-slate-950 p-6 text-white">
        <h1 className="text-xl font-semibold text-red-400">
          Investor not found
        </h1>
        <Link href="/admin/investors" className="mt-4 inline-block text-emerald-400">
          Back to investors
        </Link>
      </main>
    );
  }

  const investedCapital = investor.investments.reduce(
    (total, investment) => total + investment.amount,
    0
  );

  const committedCapital = investor.commitments.reduce(
    (total, commitment) => total + commitment.amount,
    0
  );

  const money = (amount: number) =>
    amount.toLocaleString("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 2,
    });

  return (
    <main className="min-h-screen space-y-8 bg-slate-950 p-6 text-white">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-emerald-400">
            Capital Deployment
          </h1>
          <p className="mt-2 text-slate-400">
            Investor: {investor.name}
          </p>
          <p className="text-sm text-slate-500">
            Deal investments and commitments recorded in GenXBaby.
          </p>
        </div>
        <Link
          href={`/admin/investors/${investor.id}`}
          className="rounded-lg bg-slate-800 px-4 py-2 text-sm hover:bg-slate-700"
        >
          Back to Investor
        </Link>
      </header>

      <section className="grid gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
          <p className="text-sm text-slate-400">Invested Principal</p>
          <p className="mt-2 text-2xl font-semibold">
            {money(investedCapital)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
          <p className="text-sm text-slate-400">Committed Capital</p>
          <p className="mt-2 text-2xl font-semibold">
            {money(committedCapital)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
          <p className="text-sm text-slate-400">Deal Investments</p>
          <p className="mt-2 text-2xl font-semibold">
            {investor.investments.length}
          </p>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold">Investment Records</h2>

        {investor.investments.length === 0 ? (
          <p className="rounded-xl border border-slate-800 bg-slate-900 p-5 text-slate-400">
            No deal investments have been recorded.
          </p>
        ) : (
          investor.investments.map((investment) => (
            <article
              key={investment.id}
              className="rounded-xl border border-slate-800 bg-slate-900 p-5"
            >
              <div className="flex flex-wrap justify-between gap-3">
                <div>
                  <h3 className="font-semibold">
                    {investment.deal.name}
                  </h3>
                  <p className="mt-1 text-sm text-slate-400">
                    Deal #{investment.deal.id}
                  </p>
                  {investment.deal.summary && (
                    <p className="mt-2 text-sm text-slate-500">
                      {investment.deal.summary}
                    </p>
                  )}
                </div>
                <div className="text-right">
                  <p className="font-semibold text-emerald-400">
                    {money(investment.amount)}
                  </p>
                  <p className="mt-1 text-sm text-slate-400">
                    {investment.status}
                  </p>
                </div>
              </div>
              <p className="mt-4 text-xs text-slate-500">
                Recorded {investment.createdAt.toLocaleDateString()}
              </p>
            </article>
          ))
        )}
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold">Capital Commitments</h2>

        {investor.commitments.length === 0 ? (
          <p className="rounded-xl border border-slate-800 bg-slate-900 p-5 text-slate-400">
            No capital commitments have been recorded.
          </p>
        ) : (
          investor.commitments.map((commitment) => (
            <article
              key={commitment.id}
              className="flex flex-wrap justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900 p-5"
            >
              <div>
                <p className="font-medium">
                  Commitment #{commitment.id}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {commitment.createdAt.toLocaleDateString()}
                </p>
              </div>
              <div className="text-right">
                <p className="font-semibold">
                  {money(commitment.amount)}
                </p>
                <p className="text-sm text-slate-400">
                  {commitment.status}
                </p>
              </div>
            </article>
          ))
        )}
      </section>
    </main>
  );
}
