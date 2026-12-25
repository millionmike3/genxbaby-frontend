import { requireRole } from "@/lib/auth";
import { getPrisma } from "@/lib/prisma";

export default async function OwnerCapitalAllocationPage() {
  const session = await requireRole(["OWNER"]);
  const prisma = getPrisma();

  const properties = session.ownerId
    ? await prisma.property.findMany({
        where: { ownerId: session.ownerId },
        select: { id: true, address: true, city: true, state: true, value: true },
        orderBy: { id: "desc" },
      })
    : [];

  const assets = session.ownerId
    ? await prisma.mortgageAsset.findMany({
        where: { ownerId: session.ownerId },
        select: { id: true, loanAmount: true, currentBalance: true, status: true },
        orderBy: { createdAt: "desc" },
      })
    : [];

  const money = (value: number) =>
    new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(value);

  return (
    <main className="min-h-screen space-y-6 bg-[#070b11] p-6 text-white md:p-10">
      <p className="text-sm text-[#00d6a0]">GENXBABY · OWNER</p>
      <h1 className="text-3xl font-bold">Portfolio Assets</h1>
      <section className="grid gap-4 sm:grid-cols-2">
        <article className="rounded-xl border border-slate-800 bg-[#0c131d] p-5">
          <p className="text-sm text-slate-400">Recorded Property Value</p>
          <p className="mt-2 text-2xl font-semibold">
            {money(properties.reduce((sum, item) => sum + item.value, 0))}
          </p>
        </article>
        <article className="rounded-xl border border-slate-800 bg-[#0c131d] p-5">
          <p className="text-sm text-slate-400">Mortgage Asset Balances</p>
          <p className="mt-2 text-2xl font-semibold">
            {money(assets.reduce((sum, item) => sum + item.currentBalance, 0))}
          </p>
        </article>
      </section>
      <section className="rounded-xl border border-slate-800 bg-[#0c131d] p-5">
        <h2 className="text-lg font-semibold">Property Register</h2>
        {properties.map((item) => (
          <div key={item.id} className="flex justify-between gap-3 border-b border-slate-800 py-3">
            <span>{item.address}, {item.city}, {item.state}</span>
            <span>{money(item.value)}</span>
          </div>
        ))}
        {properties.length === 0 && <p className="mt-3 text-sm text-slate-400">No properties recorded.</p>}
      </section>
      <section className="rounded-xl border border-slate-800 bg-[#0c131d] p-5">
        <h2 className="text-lg font-semibold">Mortgage Asset Register</h2>
        {assets.map((item) => (
          <div key={item.id} className="flex flex-wrap justify-between gap-3 border-b border-slate-800 py-3 text-sm">
            <span>{item.id.slice(0, 12)} · {item.status}</span>
            <span>{money(item.currentBalance)} balance</span>
          </div>
        ))}
        {assets.length === 0 && <p className="mt-3 text-sm text-slate-400">No mortgage assets recorded.</p>}
      </section>
    </main>
  );
}
