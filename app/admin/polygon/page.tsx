import { requireRole } from "@/lib/auth";
import { getPrisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

function display(value: unknown): string {
  if (value === null || value === undefined) return "—";
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  return JSON.stringify(value);
}

export default async function PolygonDashboardPage() {
  await requireRole(["ADMIN"]);
  const prisma = await getPrisma();

  const anchors = await prisma.fraudEvent.findMany({
    where: { anchorTxHash: { not: null } },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  return (
    <main className="min-h-screen bg-slate-950 text-white p-6">
      <h1 className="text-2xl font-bold mb-4">Polygon Anchoring Dashboard</h1>
      <p className="text-sm text-slate-400 mb-6">
        Transaction hashes and recorded anchor history.
      </p>

      <div className="overflow-x-auto">
        <table className="w-full text-sm text-slate-300">
          <thead>
            <tr className="border-b border-slate-800 text-left">
              <th className="py-2">User</th>
              <th>Event</th>
              <th>Fraud</th>
              <th>Risk</th>
              <th>Transaction Hash</th>
              <th>Timestamp</th>
            </tr>
          </thead>
          <tbody>
            {anchors.map((event) => {
              const payload = asRecord(event.payload);
              const scores = asRecord(payload.scores);
              return (
                <tr key={event.id} className="border-b border-slate-900">
                  <td className="py-2">{event.userId ?? "Unknown"}</td>
                  <td>{display(payload.eventId ?? event.eventType)}</td>
                  <td>{display(scores.fraud)}</td>
                  <td>{display(scores.risk)}</td>
                  <td className="font-mono text-xs break-all">{event.anchorTxHash ?? "—"}</td>
                  <td>{new Date(event.createdAt).toLocaleString()}</td>
                </tr>
              );
            })}
            {anchors.length === 0 && (
              <tr><td colSpan={6} className="py-4 text-slate-400">No anchored events found.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </main>
  );
}
