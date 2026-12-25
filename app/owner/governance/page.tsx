import { requireRole } from "@/lib/auth";

export default async function OwnerGovernancePage() {
  await requireRole(["OWNER"]);

  return (
    <main className="min-h-screen bg-[#070b11] p-6 text-white md:p-10">
      <p className="text-sm text-[#00d6a0]">GENXBABY · OWNER</p>
      <h1 className="mt-2 text-3xl font-bold">Governance</h1>
      <section className="mt-6 max-w-3xl rounded-xl border border-slate-800 bg-[#0c131d] p-6">
        <h2 className="text-lg font-semibold">Governance audit feed not connected</h2>
        <p className="mt-3 text-sm leading-6 text-slate-400">
          Governance reporting requires verified audit records and an
          established Owner scope. No global underwriting, compliance,
          behavior, or system events are exposed through this page.
        </p>
      </section>
    </main>
  );
}
