import { requireRole } from "@/lib/auth";
import { getPrisma } from "@/lib/prisma";
import Link from "next/link";

export const dynamic = "force-dynamic";

function jsonSummary(value: unknown) {
  if (value == null) return "—";
  try {
    return JSON.stringify(value);
  } catch {
    return "Unavailable";
  }
}

export default async function AdminPricingDashboard() {
  await requireRole(["ADMIN"]);
  const prisma = await getPrisma();

  const [llpa, sheets, results] = await Promise.all([
    prisma.llpaGrid.findMany({
      orderBy: [
        { productType: "asc" },
        { purpose: "asc" },
        { occupancy: "asc" },
        { ficoMin: "asc" },
        { ltvMin: "asc" },
      ],
      take: 100,
    }),
    prisma.investorPricingSheet.findMany({
      orderBy: { createdAt: "desc" },
      include: { investor: { select: { name: true } } },
      take: 50,
    }),
    prisma.pricingResult.findMany({
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
  ]);

  return (
    <main className="min-h-screen bg-slate-950 text-white p-6 space-y-10">
      <header>
        <h1 className="text-3xl font-bold text-[#3CF46B] mb-2">
          Pricing Engine Dashboard
        </h1>
        <p className="text-sm text-slate-400">
          Recorded LLPA grids, investor pricing sheets, and pricing results.
        </p>
      </header>

      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold">LLPA Grid</h2>
          <Link href="/admin/pricing/llpa" className="text-sm text-emerald-400 hover:underline">
            View LLPA grid
          </Link>
        </div>
        <div className="overflow-x-auto bg-neutral-900 border border-neutral-700 rounded-xl">
          <table className="w-full text-left text-xs">
            <thead className="text-slate-300 border-b border-neutral-700">
              <tr>
                <th className="p-3">Product</th>
                <th className="p-3">Purpose</th>
                <th className="p-3">Occupancy</th>
                <th className="p-3">FICO</th>
                <th className="p-3">LTV</th>
                <th className="p-3">LLPA (bps)</th>
                <th className="p-3">Investor</th>
              </tr>
            </thead>
            <tbody>
              {llpa.map((row) => (
                <tr key={row.id} className="border-b border-neutral-800">
                  <td className="p-3">{row.productType}</td>
                  <td className="p-3">{row.purpose}</td>
                  <td className="p-3">{row.occupancy}</td>
                  <td className="p-3">{row.ficoMin}–{row.ficoMax}</td>
                  <td className="p-3">{row.ltvMin}–{row.ltvMax}</td>
                  <td className="p-3">{row.llpaBps}</td>
                  <td className="p-3">{row.investor}</td>
                </tr>
              ))}
              {llpa.length === 0 && (
                <tr><td colSpan={7} className="p-4 text-slate-400">No LLPA entries found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-slate-500 mt-2">Showing up to 100 records.</p>
      </section>

      <section>
        <h2 className="text-xl font-semibold mb-4">Investor Pricing Sheets</h2>
        <div className="space-y-3">
          {sheets.map((sheet) => (
            <article key={sheet.id} className="bg-neutral-900 border border-neutral-700 rounded-xl p-5">
              <h3 className="font-semibold">{sheet.investor?.name ?? "Unassigned investor"}</h3>
              <p className="text-sm text-slate-300 mt-1">
                Program: {sheet.programName ?? "Not specified"}
              </p>
              <p className="text-sm text-slate-400">
                Base rate: {sheet.baseRate == null ? "—" : `${sheet.baseRate}%`}
              </p>
              <p className="text-sm text-slate-400">
                Effective: {sheet.effectiveAt ? new Date(sheet.effectiveAt).toLocaleDateString() : "Not specified"}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Created: {new Date(sheet.createdAt).toLocaleString()}
              </p>
              <Link
                href={`/admin/pricing/sheets/${sheet.id}`}
                className="inline-block mt-3 text-sm text-emerald-400 hover:underline"
              >
                View sheet
              </Link>
            </article>
          ))}
          {sheets.length === 0 && (
            <p className="text-sm text-slate-400">No investor pricing sheets found.</p>
          )}
        </div>
      </section>

      <section>
        <h2 className="text-xl font-semibold mb-4">Recorded Pricing Results</h2>
        <div className="overflow-x-auto bg-neutral-900 border border-neutral-700 rounded-xl">
          <table className="w-full text-left text-xs">
            <thead className="text-slate-300 border-b border-neutral-700">
              <tr>
                <th className="p-3">Result ID</th>
                <th className="p-3">Application</th>
                <th className="p-3">Final Rate</th>
                <th className="p-3">Components</th>
                <th className="p-3">Created</th>
              </tr>
            </thead>
            <tbody>
              {results.map((result) => (
                <tr key={result.id} className="border-b border-neutral-800 align-top">
                  <td className="p-3 font-mono">{result.id}</td>
                  <td className="p-3 font-mono">{result.applicationId ?? "—"}</td>
                  <td className="p-3">{result.finalRate == null ? "—" : `${result.finalRate}%`}</td>
                  <td className="p-3 max-w-sm truncate" title={jsonSummary(result.components)}>
                    {jsonSummary(result.components)}
                  </td>
                  <td className="p-3">{new Date(result.createdAt).toLocaleString()}</td>
                </tr>
              ))}
              {results.length === 0 && (
                <tr><td colSpan={5} className="p-4 text-slate-400">No pricing results found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-slate-500 mt-2">Showing up to 50 records.</p>
      </section>
    </main>
  );
}
