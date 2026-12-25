import { requireRole } from "@/lib/auth";
import { getPrisma } from "@/lib/prisma";

export default async function OwnerControlRoomPage() {
  const session = await requireRole(["OWNER"]);
  const prisma = getPrisma();

  if (!session.ownerId) {
    return <main className="min-h-screen bg-[#070b11] p-8 text-white">Owner record not available.</main>;
  }

  const [properties, assets] = await Promise.all([
    prisma.property.count({ where: { ownerId: session.ownerId } }),
    prisma.mortgageAsset.findMany({
      where: { ownerId: session.ownerId },
      select: { id: true, status: true, currentBalance: true },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
  ]);

  const balance = assets.reduce((sum, asset) => sum + asset.currentBalance, 0);

  return (
    <main className="min-h-screen space-y-6 bg-[#070b11] p-6 text-white md:p-10">
      <p className="text-sm text-[#00d6a0]">GENXBABY · OWNER</p>
      <h1 className="text-3xl font-bold">Owner Control Room</h1>
      <p className="text-sm text-slate-400">Verified portfolio records only.</p>
      <section className="grid gap-4 sm:grid-cols-3">
        <article className="rounded-xl border border-slate-800 bg-[#0c131d] p-5">
          <p className="text-sm text-slate-400">Properties</p>
          <p className="mt-2 text-2xl font-semibold">{properties}</p>
        </article>
        <article className="rounded-xl border border-slate-800 bg-[#0c131d] p-5">
          <p className="text-sm text-slate-400">Mortgage Assets</p>
          <p className="mt-2 text-2xl font-semibold">{assets.length}</p>
        </article>
        <article className="rounded-xl border border-slate-800 bg-[#0c131d] p-5">
          <p className="text-sm text-slate-400">Recorded Balance</p>
          <p className="mt-2 text-2xl font-semibold">
            {new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(balance)}
          </p>
        </article>
      </section>
      <section className="rounded-xl border border-slate-800 bg-[#0c131d] p-5">
        <h2 className="text-lg font-semibold">Operational feeds</h2>
        <p className="mt-2 text-sm leading-6 text-slate-400">
          Application underwriting, fraud, compliance, and execution feeds are
          not displayed until their records can be securely scoped to this Owner.
          This page does not imply that those services are healthy or unhealthy.
        </p>
      </section>
    </main>
  );
}
