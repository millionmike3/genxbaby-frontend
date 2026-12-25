import { requireRole } from "@/lib/auth";
import { getPrisma } from "@/lib/prisma";

export default async function OwnerRevenuePage() {
  const session = await requireRole(["OWNER"]);
  const prisma = getPrisma();

  const properties = session.ownerId
    ? await prisma.property.findMany({
        where: { ownerId: session.ownerId },
        select: { id: true, address: true, city: true, state: true, cashflow: true },
        orderBy: { id: "desc" },
      })
    : [];

  const totalCashflow = properties.reduce((sum, property) => sum + property.cashflow, 0);
  const money = (value: number) =>
    new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(value);

  return (
    <main className="min-h-screen space-y-6 bg-[#070b11] p-6 text-white md:p-10">
      <p className="text-sm text-[#00d6a0]">GENXBABY · OWNER</p>
      <h1 className="text-3xl font-bold">Portfolio Cashflow</h1>
      <section className="rounded-xl border border-slate-800 bg-[#0c131d] p-5">
        <p className="text-sm text-slate-400">Recorded Property Cashflow</p>
        <p className="mt-2 text-3xl font-semibold">{money(totalCashflow)}</p>
        <p className="mt-2 text-xs text-slate-500">
          Sum of recorded Property.cashflow values; frequency is not specified by the current schema.
        </p>
      </section>
      <section className="rounded-xl border border-slate-800 bg-[#0c131d] p-5">
        <h2 className="text-lg font-semibold">Property Cashflow Register</h2>
        <div className="mt-4 space-y-3">
          {properties.length === 0 ? (
            <p className="text-sm text-slate-400">No properties recorded.</p>
          ) : properties.map((property) => (
            <div key={property.id} className="flex flex-wrap justify-between gap-2 border-b border-slate-800 py-3">
              <span>{property.address}, {property.city}, {property.state}</span>
              <span>{money(property.cashflow)}</span>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
