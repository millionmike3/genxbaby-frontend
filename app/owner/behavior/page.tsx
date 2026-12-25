import { requireRole } from "@/lib/auth";

export default async function OwnerBehaviorPage() {
  await requireRole(["OWNER"]);

  return (
    <main className="min-h-screen bg-[#070b11] p-6 text-white md:p-10">
      <p className="text-sm text-[#00d6a0]">GENXBABY · OWNER</p>
      <h1 className="mt-2 text-3xl font-bold">Borrower Behavior</h1>
      <section className="mt-6 max-w-3xl rounded-xl border border-slate-800 bg-[#0c131d] p-6">
        <h2 className="text-lg font-semibold">Behavior data is not Owner-scoped</h2>
        <p className="mt-3 text-sm leading-6 text-slate-400">
          Recorded behavior snapshots are associated with applications, but
          the current schema does not establish which applications belong to
          this Owner. Behavior metrics will appear here after that ownership
          relationship is verified. No cross-Owner borrower data is exposed.
        </p>
      </section>
    </main>
  );
}
