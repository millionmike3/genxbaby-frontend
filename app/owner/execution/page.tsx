import { requireRole } from "@/lib/auth";
import { getPrisma } from "@/lib/prisma";

export default async function OwnerExecutionPage() {
  const session = await requireRole(["OWNER"]);
  const prisma = getPrisma();

  const assets = session.ownerId
    ? await prisma.mortgageAsset.findMany({
        where: { ownerId: session.ownerId },
        select: { id: true, status: true, loanAmount: true, currentBalance: true, interestRate: true },
        orderBy: { createdAt: "desc" },
        take: 100,
      })
    : [];

  const money = (value: number) =>
    new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(value);

  return (
    <main className="min-h-screen space-y-6 bg-[#070b11] p-6 text-white md:p-10">
      <p className="text-sm text-[#00d6a0]">GENXBABY · OWNER</p>
      <h1 className="text-3xl font-bold">Asset Execution Register</h1>
      <p className="text-sm text-slate-400">
        Recorded mortgage assets and their current statuses. This is not a live trading or loan execution feed.
      </p>
      <section className="rounded-xl border border-slate-800 bg-[#0c131d] p-5">
        {assets.length === 0 ? (
          <p className="text-sm text-slate-400">No mortgage assets recorded.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-slate-400">
                <tr className="border-b border-slate-700">
                  <th className="py-3 pr-4">Asset</th>
                  <th className="py-3 pr-4">Status</th>
                  <th className="py-3 pr-4">Original Amount</th>
                  <th className="py-3 pr-4">Balance</th>
                  <th className="py-3">Rate</th>
                </tr>
              </thead>
              <tbody>
                {assets.map((asset) => (
                  <tr key={asset.id} className="border-b border-slate-800">
                    <td className="py-3 pr-4">{asset.id.slice(0, 12)}</td>
                    <td className="py-3 pr-4">{asset.status}</td>
                    <td className="py-3 pr-4">{money(asset.loanAmount)}</td>
                    <td className="py-3 pr-4">{money(asset.currentBalance)}</td>
                    <td className="py-3">{asset.interestRate}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
