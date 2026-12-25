import { requireRole } from "@/lib/auth";

export default async function OwnerSystemHealthPage() {
  await requireRole(["OWNER"]);

  return (
    <main className="min-h-screen bg-[#070b11] p-6 text-white md:p-10">
      <p className="text-sm text-[#00d6a0]">GENXBABY · OWNER</p>
      <h1 className="mt-2 text-3xl font-bold">System Health</h1>
      <section className="mt-6 max-w-3xl rounded-xl border border-slate-800 bg-[#0c131d] p-6">
        <h2 className="text-lg font-semibold">Service telemetry not connected</h2>
        <p className="mt-3 text-sm leading-6 text-slate-400">
          Live service health requires authenticated telemetry from the
          respective backend services. Database application records are not
          used as a substitute for service health checks. No uptime or health
          status is inferred on this page.
        </p>
      </section>
    </main>
  );
}
