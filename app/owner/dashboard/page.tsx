import { requireRole } from "@/lib/auth";
import { getPrisma } from "@/lib/prisma";

export default async function OwnerDashboardPage() {
  const session = await requireRole(["OWNER"]);
  const prisma = getPrisma();

  if (!session.ownerId) {
    return (
      <main className="min-h-screen bg-[#070b11] p-8 text-white">
        <h1 className="text-2xl font-semibold">Owner Dashboard</h1>
        <p className="mt-3 text-slate-400">
          Your account does not have an Owner record yet.
        </p>
      </main>
    );
  }

  const owner = await prisma.owner.findUnique({
    where: { id: session.ownerId },
    select: { id: true, userId: true, fullName: true, email: true },
  });

  if (!owner) {
    return (
      <main className="min-h-screen bg-[#070b11] p-8 text-white">
        <h1 className="text-2xl font-semibold">Owner Dashboard</h1>
        <p className="mt-3 text-slate-400">Owner record not found.</p>
      </main>
    );
  }

  const [propertyCount, entityCount, mortgageAssetCount, mortgageAssets] =
    await Promise.all([
      prisma.property.count({ where: { ownerId: owner.id } }),
      prisma.ownershipEntity.count({ where: { ownerId: owner.userId } }),
      prisma.mortgageAsset.count({ where: { ownerId: owner.id } }),
      prisma.mortgageAsset.findMany({
        where: { ownerId: owner.id },
        select: {
          id: true,
          loanAmount: true,
          currentBalance: true,
          interestRate: true,
          termMonths: true,
          status: true,
        },
        orderBy: { createdAt: "desc" },
        take: 10,
      }),
    ]);

  const money = (value: number) =>
    new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(value);

  const metrics = [
    { label: "Properties", value: propertyCount },
    { label: "Ownership Entities", value: entityCount },
    { label: "Mortgage Assets", value: mortgageAssetCount },
    {
      label: "Outstanding Asset Balance",
      value: money(
        mortgageAssets.reduce((total, asset) => total + asset.currentBalance, 0)
      ),
    },
  ];

  return (
    <main className="min-h-screen space-y-8 bg-[#070b11] p-6 text-white md:p-10">
      <header>
        <p className="text-sm text-[#00d6a0]">GENXBABY · OWNER</p>
        <h1 className="mt-2 text-3xl font-bold">Owner Dashboard</h1>
        <p className="mt-2 text-slate-400">
          {owner.fullName || owner.email || session.email}
          {" · "}
          Your organization’s recorded assets and portfolio activity.
        </p>
      </header>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map((metric) => (
          <article
            key={metric.label}
            className="rounded-xl border border-slate-800 bg-[#0c131d] p-5"
          >
            <p className="text-sm text-slate-400">{metric.label}</p>
            <p className="mt-3 text-2xl font-semibold">
              {metric.value.toLocaleString()}
            </p>
          </article>
        ))}
      </section>

      <section className="rounded-xl border border-slate-800 bg-[#0c131d] p-5">
        <h2 className="text-xl font-semibold">Mortgage Asset Register</h2>
        <p className="mt-1 text-sm text-slate-400">
          Assets associated with your verified Owner record.
        </p>

        {mortgageAssets.length === 0 ? (
          <p className="mt-5 text-sm text-slate-400">
            No mortgage assets have been recorded for this Owner.
          </p>
        ) : (
          <div className="mt-5 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-slate-400">
                <tr className="border-b border-slate-700">
                  <th className="py-3 pr-4">Asset</th>
                  <th className="py-3 pr-4">Status</th>
                  <th className="py-3 pr-4">Original Amount</th>
                  <th className="py-3 pr-4">Current Balance</th>
                  <th className="py-3 pr-4">Rate</th>
                  <th className="py-3">Term</th>
                </tr>
              </thead>
              <tbody>
                {mortgageAssets.map((asset) => (
                  <tr key={asset.id} className="border-b border-slate-800">
                    <td className="py-3 pr-4">{asset.id.slice(0, 12)}</td>
                    <td className="py-3 pr-4">{asset.status}</td>
                    <td className="py-3 pr-4">{money(asset.loanAmount)}</td>
                    <td className="py-3 pr-4">{money(asset.currentBalance)}</td>
                    <td className="py-3 pr-4">{asset.interestRate}%</td>
                    <td className="py-3">{asset.termMonths} months</td>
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
