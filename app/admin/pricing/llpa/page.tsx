import { requireRole } from "@/lib/auth";
import { getPrisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function LLPAAdminPage() {
  await requireRole(["ADMIN"]);
  const prisma = await getPrisma();

  const rows = await prisma.llpaGrid.findMany({
    orderBy: [
      { productType: "asc" },
      { purpose: "asc" },
      { occupancy: "asc" },
      { ficoMin: "asc" },
      { ltvMin: "asc" },
    ],
  });

  return (
    <main className="min-h-screen bg-slate-950 text-white px-6 py-10 space-y-6">
      <header>
        <h1 className="text-3xl font-bold text-[#3CF46B]">LLPA Grid</h1>
        <p className="text-sm text-slate-400 mt-2">
          Database records used for loan-level price adjustments.
        </p>
      </header>

      <div className="overflow-x-auto border border-neutral-700 rounded-xl bg-neutral-900">
        <table className="w-full text-left text-sm">
          <thead className="bg-neutral-800 text-slate-300">
            <tr>
              <th className="p-3">Investor</th>
              <th className="p-3">Product</th>
              <th className="p-3">Purpose</th>
              <th className="p-3">Occupancy</th>
              <th className="p-3">FICO range</th>
              <th className="p-3">LTV range</th>
              <th className="p-3">Term (months)</th>
              <th className="p-3">LLPA (bps)</th>
              <th className="p-3">Created</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="border-t border-neutral-800">
                <td className="p-3">{row.investor}</td>
                <td className="p-3">{row.productType}</td>
                <td className="p-3">{row.purpose}</td>
                <td className="p-3">{row.occupancy}</td>
                <td className="p-3">{row.ficoMin}–{row.ficoMax}</td>
                <td className="p-3">{row.ltvMin}–{row.ltvMax}</td>
                <td className="p-3">{row.termMonths}</td>
                <td className="p-3 font-semibold text-emerald-400">{row.llpaBps}</td>
                <td className="p-3">{new Date(row.createdAt).toLocaleDateString()}</td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={9} className="p-5 text-slate-400">
                  No LLPA grid records found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-slate-500">{rows.length} records.</p>
    </main>
  );
}
