import { requireRole } from "@/lib/auth";

export default async function OwnerFraudPage() {
  await requireRole(["OWNER"]);

  return (
    <main className="min-h-screen bg-[#070b11] p-6 text-white md:p-10">
      <p className="text-sm text-[#00d6a0]">GENXBABY · OWNER</p>
      <h1 className="mt-2 text-3xl font-bold">Fraud Monitoring</h1>
      <section className="mt-6 max-w-3xl rounded-xl border border-slate-800 bg-[#0c131d] p-6">
        <h2 className="text-lg font-semibold">Owner-scoped fraud feed unavailable</h2>
        <p className="mt-3 text-sm leading-6 text-slate-400">
          Fraud events are recorded against users and applications. The
          current schema does not provide a verified Owner relationship for
          those records. This page will show authorized events when that
          relationship is established; it will not expose global fraud records.
        </p>
      </section>
    </main>
  );
}
