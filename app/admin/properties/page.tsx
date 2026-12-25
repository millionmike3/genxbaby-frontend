import { requireRole } from "@/lib/auth";
import { getPrisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function AdminPropertiesPage() {
  await requireRole(["ADMIN"]);
  const prisma = await getPrisma();

  const properties = await prisma.property.findMany({
    orderBy: { createdAt: "desc" },
  });

  return (
    <main className="min-h-screen bg-slate-900 text-white px-6 md:px-10 py-12 space-y-8">
      <h1 className="text-3xl font-bold text-emerald-400">Properties</h1>

      {properties.length === 0 ? (
        <p className="text-neutral-400">No properties found.</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {properties.map((property) => (
            <article key={property.id} className="border border-neutral-700 bg-neutral-800/40 rounded-xl p-6">
              <h2 className="text-xl font-semibold">{property.address}</h2>
              <p className="text-sm text-neutral-400">
                {[property.city, property.state, property.zip].filter(Boolean).join(", ")}
              </p>
              <div className="mt-4 space-y-2 text-sm">
                <p><span className="text-neutral-400">Type:</span> {property.type ?? "—"}</p>
                <p><span className="text-neutral-400">Purchase Price:</span> {property.purchasePrice == null ? "—" : `$${property.purchasePrice.toLocaleString()}`}</p>
                <p><span className="text-neutral-400">Current Value:</span> {property.currentValue == null ? "—" : `$${property.currentValue.toLocaleString()}`}</p>
                <p><span className="text-neutral-400">Cash Flow:</span> {property.cashflow == null ? "—" : `$${property.cashflow.toLocaleString()}`}</p>
                <p><span className="text-neutral-400">Owner ID:</span> {property.ownerId}</p>
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
