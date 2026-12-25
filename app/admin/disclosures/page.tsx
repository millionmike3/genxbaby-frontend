import { requireRole } from "@/lib/auth";
import { getPrisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function AdminDisclosuresPage() {
  await requireRole(["ADMIN", "OWNER"]);

  const prisma = getPrisma();

  const apps = await prisma.application.findMany({
    where: {
      status: { in: ["SUBMITTED", "submitted"] },
    },
    orderBy: { createdAt: "desc" },
    take: 50,
    select: {
      id: true,
      status: true,
      createdAt: true,
      borrower: {
        select: { fullName: true },
      },
      disclosures: {
        select: {
          id: true,
          type: true,
          title: true,
          url: true,
          createdAt: true,
        },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  const totalDisclosures = apps.reduce(
    (total, app) => total + app.disclosures.length,
    0
  );

  return (
    <main className="min-h-screen bg-slate-950 text-white p-6 space-y-6">
      <header>
        <h1 className="text-2xl font-bold text-emerald-400">
          Disclosure Management
        </h1>
        <p className="mt-2 text-sm text-slate-400">
          Review disclosure records associated with submitted applications.
        </p>
      </header>

      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-lg border border-slate-800 bg-slate-900 p-4">
          <p className="text-sm text-slate-400">Submitted Applications</p>
          <p className="text-2xl font-semibold">{apps.length}</p>
        </div>
        <div className="rounded-lg border border-slate-800 bg-slate-900 p-4">
          <p className="text-sm text-slate-400">Existing Disclosure Records</p>
          <p className="text-2xl font-semibold">{totalDisclosures}</p>
        </div>
        <div className="rounded-lg border border-slate-800 bg-slate-900 p-4">
          <p className="text-sm text-slate-400">Generation</p>
          <p className="text-sm font-semibold text-amber-400">
            Temporarily disabled
          </p>
        </div>
      </section>

      <div className="rounded-lg border border-amber-800/60 bg-amber-950/30 p-4 text-sm text-amber-200">
        New disclosure issuance is disabled until approved mortgage disclosure
        templates and borrower-data mapping are implemented. Existing records
        remain available below.
      </div>

      <section className="overflow-x-auto rounded-lg border border-slate-800 bg-slate-900">
        <table className="w-full text-sm text-slate-300">
          <thead>
            <tr className="border-b border-slate-800 text-left">
              <th className="p-3">Application</th>
              <th className="p-3">Borrower</th>
              <th className="p-3">Status</th>
              <th className="p-3">Disclosure Records</th>
            </tr>
          </thead>
          <tbody>
            {apps.map((app) => (
              <tr key={app.id} className="border-b border-slate-800/70">
                <td className="p-3 font-mono text-xs">{app.id}</td>
                <td className="p-3">
                  {app.borrower?.fullName || "Unknown borrower"}
                </td>
                <td className="p-3">{app.status}</td>
                <td className="p-3">
                  {app.disclosures.length === 0 ? (
                    <span className="text-slate-500">No records</span>
                  ) : (
                    <ul className="space-y-2">
                      {app.disclosures.map((disclosure) => (
                        <li key={disclosure.id}>
                          <span className="font-medium">
                            {disclosure.title || disclosure.type}
                          </span>
                          <span className="ml-2 text-xs text-slate-500">
                            {disclosure.createdAt.toLocaleDateString()}
                          </span>
                          {disclosure.url && (
                            <a
                              href={disclosure.url}
                              target="_blank"
                              rel="noreferrer"
                              className="ml-3 text-emerald-400 hover:underline"
                            >
                              View file
                            </a>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </td>
              </tr>
            ))}
            {apps.length === 0 && (
              <tr>
                <td colSpan={4} className="p-6 text-center text-slate-500">
                  No submitted applications found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </section>
    </main>
  );
}
