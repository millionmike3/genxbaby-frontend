import { requireRole } from "@/lib/auth";
import { getPrisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function ServicingEnginePage() {
  await requireRole(["ADMIN"]);
  const prisma = await getPrisma();

  const applications = await prisma.application.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      borrower: {
        select: { firstName: true, lastName: true, email: true },
      },
      servicingRecord: {
        include: {
          events: {
            orderBy: { createdAt: "desc" },
            take: 1,
          },
          riskSignals: true,
          eventScore: true,
        },
      },
    },
  });

  const records = applications.filter((application) => application.servicingRecord);

  return (
    <main className="min-h-screen bg-slate-900 text-white p-6 md:p-10 space-y-8">
      <header>
        <h1 className="text-3xl font-bold text-emerald-400">Servicing Engine</h1>
        <p className="text-slate-300 mt-2">
          Servicing records and recorded activity linked to mortgage applications.
        </p>
      </header>

      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="border border-neutral-700 rounded-lg p-4">
          <p className="text-sm text-slate-400">Applications</p>
          <p className="text-2xl font-semibold">{applications.length}</p>
        </div>
        <div className="border border-neutral-700 rounded-lg p-4">
          <p className="text-sm text-slate-400">Servicing Records</p>
          <p className="text-2xl font-semibold">{records.length}</p>
        </div>
        <div className="border border-neutral-700 rounded-lg p-4">
          <p className="text-sm text-slate-400">Without Servicing Record</p>
          <p className="text-2xl font-semibold">{applications.length - records.length}</p>
        </div>
      </section>

      <section className="overflow-x-auto border border-neutral-700 rounded-xl p-4">
        <table className="w-full text-left text-sm">
          <thead className="text-slate-400 border-b border-neutral-700">
            <tr>
              <th className="py-3 pr-3">Application</th>
              <th className="pr-3">Borrower</th>
              <th className="pr-3">Property</th>
              <th className="pr-3">Status</th>
              <th className="pr-3">Delinquency</th>
              <th className="pr-3">Latest Event</th>
              <th className="pr-3">Risk Signals</th>
              <th>Performance</th>
            </tr>
          </thead>
          <tbody>
            {records.map((application) => {
              const record = application.servicingRecord!;
              const borrowerName = [
                application.borrower?.firstName,
                application.borrower?.lastName,
              ].filter(Boolean).join(" ") || application.borrower?.email || "—";
              return (
                <tr key={application.id} className="border-b border-neutral-800">
                  <td className="py-3 pr-3 font-mono text-xs">{application.id}</td>
                  <td className="pr-3">{borrowerName}</td>
                  <td className="pr-3">{application.propertyAddress ?? "—"}</td>
                  <td className="pr-3">{record.status}</td>
                  <td className="pr-3">{record.delinquencyDays ?? "—"}</td>
                  <td className="pr-3">{record.events[0]?.eventType ?? "No events"}</td>
                  <td className="pr-3">{record.riskSignals ? 1 : 0}</td>
                  <td>{record.performanceScore ?? "—"}</td>
                </tr>
              );
            })}
            {records.length === 0 && (
              <tr><td colSpan={8} className="py-4 text-slate-400">No servicing records found.</td></tr>
            )}
          </tbody>
        </table>
      </section>
    </main>
  );
}

