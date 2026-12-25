import Link from "next/link";
import { getPrisma } from "@/lib/prisma";
export const dynamic = "force-dynamic";

function money(value: number) {
  return `$${value.toLocaleString("en-US", {
    maximumFractionDigits: 2,
  })}`;
}

function statusClass(status?: string | null) {
  if (status === "APPROVED") return "text-emerald-400";
  if (status === "REJECTED") return "text-red-400";
  if (status === "PENDING") return "text-yellow-400";
  return "text-slate-400";
}

export default async function AdminInvestorsPage() {
  const prisma = await getPrisma();

  const investors = await prisma.investor.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      createdAt: true,
      investorPotentialScore: true,
      investorPotentialBand: true,
    },
  });

  const rows = await Promise.all(
    investors.map(async (investor) => {
      const [
        commitments,
        investments,
        fundingRequests,
        pricingSheet,
        allocationDynamics,
        onboarding,
      ] = await Promise.all([
        prisma.commitment.findMany({
          where: { investorId: investor.id },
          orderBy: { createdAt: "desc" },
        }),
        prisma.investment.findMany({
          where: { investorId: investor.id },
          orderBy: { createdAt: "desc" },
          include: { deal: { select: { id: true, name: true } } },
        }),
        prisma.fundingRequest.findMany({
          where: { investorId: investor.id },
          orderBy: { createdAt: "desc" },
        }),
        prisma.investorPricingSheet.findUnique({
          where: { investorId: investor.id },
        }),
        prisma.investorAllocationDynamics.findMany({
          where: { investorId: investor.id },
          orderBy: { createdAt: "desc" },
        }),
        prisma.investorOnboarding.findFirst({
          where: { investorId: investor.id },
          orderBy: { createdAt: "desc" },
          select: { status: true, createdAt: true },
        }),
      ]);

      return {
        ...investor,
        commitments,
        investments,
        fundingRequests,
        pricingSheet,
        allocationDynamics,
        onboarding,
        committedTotal: commitments.reduce(
          (sum, item) => sum + item.amount,
          0
        ),
        investedTotal: investments.reduce(
          (sum, item) => sum + item.amount,
          0
        ),
      };
    })
  );

  const fundingRequests = rows.flatMap((investor) =>
    investor.fundingRequests.map((request) => ({
      ...request,
      investorName: investor.name,
    }))
  );

  return (
    <main className="min-h-screen bg-slate-950 text-white p-6 space-y-10">
      <header>
        <h1 className="text-3xl font-bold text-emerald-400">
          Investor Portal Dashboard
        </h1>
        <p className="text-sm text-slate-400 mt-2">
          Investor onboarding, commitments, deployed principal, funding
          requests, pricing sheets, and allocation analytics.
        </p>
      </header>

      <section>
        <h2 className="text-xl font-semibold mb-4">
          Investor Onboarding and Capital
        </h2>

        <div className="overflow-x-auto rounded-xl border border-slate-800">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-900 text-slate-300">
              <tr>
                <th className="p-3 text-left">Investor</th>
                <th className="p-3 text-left">Onboarding</th>
                <th className="p-3 text-right">Committed</th>
                <th className="p-3 text-right">Invested Principal</th>
                <th className="p-3 text-center">Allocation Records</th>
                <th className="p-3 text-left">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((investor) => (
                <tr key={investor.id} className="border-t border-slate-800">
                  <td className="p-3">
                    <div className="font-medium">{investor.name}</div>
                    <div className="text-xs text-slate-400">
                      {investor.email ?? "No email"}
                    </div>
                    <div className="text-xs text-slate-500">
                      {investor.phone ?? ""}
                    </div>
                  </td>
                  <td className={`p-3 ${statusClass(investor.onboarding?.status)}`}>
                    {investor.onboarding?.status ?? "NOT STARTED"}
                  </td>
                  <td className="p-3 text-right">
                    {money(investor.committedTotal)}
                  </td>
                  <td className="p-3 text-right">
                    {money(investor.investedTotal)}
                  </td>
                  <td className="p-3 text-center">
                    {investor.allocationDynamics.length}
                  </td>
                  <td className="p-3">
                    <Link
                      href={`/admin/investors/${investor.id}`}
                      className="text-emerald-400 hover:text-emerald-300"
                    >
                      View Investor
                    </Link>
                  </td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-6 text-center text-slate-400">
                    No investors found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2 className="text-xl font-semibold mb-4">Funding Requests</h2>
        <div className="space-y-3">
          {fundingRequests.map((request) => (
            <div
              key={request.id}
              className="rounded-xl border border-slate-800 bg-slate-900 p-4"
            >
              <div className="flex flex-wrap justify-between gap-2">
                <div className="font-medium">{request.investorName}</div>
                <div className="text-sm text-slate-400">
                  {request.status}
                </div>
              </div>
              <div className="mt-2 text-sm text-slate-300">
                {request.type} · {money(request.amount)}
              </div>
              <div className="mt-1 text-xs text-slate-500">
                {request.createdAt.toLocaleString()}
              </div>
            </div>
          ))}
          {fundingRequests.length === 0 && (
            <p className="text-sm text-slate-400">No funding requests found.</p>
          )}
        </div>
      </section>

      <section>
        <h2 className="text-xl font-semibold mb-4">Investor Pricing Sheets</h2>
        <div className="space-y-3">
          {rows.filter((row) => row.pricingSheet).map((investor) => (
            <div
              key={investor.pricingSheet!.id}
              className="rounded-xl border border-slate-800 bg-slate-900 p-4"
            >
              <div className="font-medium">{investor.name}</div>
              <div className="mt-1 text-sm text-slate-300">
                {investor.pricingSheet!.programName ?? "Pricing sheet"}
              </div>
              <div className="mt-1 text-xs text-slate-400">
                Base rate: {investor.pricingSheet!.baseRate ?? "Not specified"}
                {" · "}
                Effective: {investor.pricingSheet!.effectiveAt
                  ? investor.pricingSheet!.effectiveAt.toLocaleDateString()
                  : "Not specified"}
              </div>
              <Link
                href={`/admin/pricing/sheets/${investor.pricingSheet!.id}`}
                className="mt-3 inline-block text-sm text-emerald-400 hover:text-emerald-300"
              >
                View Pricing Sheet
              </Link>
            </div>
          ))}
          {!rows.some((row) => row.pricingSheet) && (
            <p className="text-sm text-slate-400">
              No investor pricing sheets found.
            </p>
          )}
        </div>
      </section>

      <section>
        <h2 className="text-xl font-semibold mb-4">
          Allocation Analytics
        </h2>
        <div className="space-y-3">
          {rows.flatMap((investor) =>
            investor.allocationDynamics.map((record) => (
              <div
                key={record.id}
                className="rounded-xl border border-slate-800 bg-slate-900 p-4"
              >
                <div className="font-medium">{investor.name}</div>
                <div className="mt-1 text-xs text-slate-500">
                  Recorded {record.createdAt.toLocaleString()}
                </div>
                <pre className="mt-3 overflow-x-auto whitespace-pre-wrap text-xs text-slate-300">
                  {JSON.stringify(
                    {
                      allocation: record.allocation,
                      dynamics: record.dynamics,
                      metadata: record.metadata,
                    },
                    null,
                    2
                  )}
                </pre>
              </div>
            ))
          )}
          {!rows.some((row) => row.allocationDynamics.length > 0) && (
            <p className="text-sm text-slate-400">
              No allocation analytics records found.
            </p>
          )}
        </div>
      </section>
    </main>
  );
}
