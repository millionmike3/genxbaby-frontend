import { ScoringDAL } from "@/lib/dal/scoring";

export const dynamic = "force-dynamic";

export default async function AdminAnalyticsPage() {
  const since = new Date();
  since.setDate(since.getDate() - 7);

  const recent = await ScoringDAL.getRecentScores(200, since);

  const average = (values: Array<number | null>) => {
    const valid = values.filter((v): v is number => typeof v === "number");
    return valid.length
      ? (valid.reduce((sum, value) => sum + value, 0) / valid.length).toFixed(1)
      : "N/A";
  };

  const highestRisk = [...recent].sort(
    (a, b) => (b.riskScore ?? 0) - (a.riskScore ?? 0)
  );

  return (
    <main className="p-6 space-y-8 bg-slate-950 text-white min-h-screen">
      <header>
        <h1 className="text-2xl font-bold">System Analytics</h1>
        <p className="text-sm text-slate-400">
          Scoring activity from the last seven days.
        </p>
      </header>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          ["Average Fraud Score", average(recent.map((r) => r.fraudScore))],
          ["Average Risk Score", average(recent.map((r) => r.riskScore))],
          ["Average Impulsiveness", average(recent.map((r) => r.impulsivenessScore))],
        ].map(([label, value]) => (
          <div key={label} className="border border-slate-800 rounded-lg p-4">
            <p className="text-xs text-slate-400">{label}</p>
            <p className="text-2xl font-semibold mt-2">{value}</p>
          </div>
        ))}
      </section>

      <section className="border border-slate-800 rounded-lg p-4 overflow-x-auto">
        <h2 className="text-lg font-semibold mb-4">Highest-Risk Scoring Records</h2>
        {recent.length === 0 ? (
          <p className="text-sm text-slate-400">No scoring records found in this period.</p>
        ) : (
          <table className="w-full text-sm text-slate-300">
            <thead>
              <tr className="border-b border-slate-700 text-left">
                <th className="py-2 pr-4">Application</th>
                <th className="py-2 pr-4">User ID</th>
                <th className="py-2 pr-4">Fraud</th>
                <th className="py-2 pr-4">Risk</th>
                <th className="py-2 pr-4">Impulsiveness</th>
                <th className="py-2">Created</th>
              </tr>
            </thead>
            <tbody>
              {highestRisk.slice(0, 30).map((record) => (
                <tr key={record.id} className="border-b border-slate-800">
                  <td className="py-2 pr-4 font-mono">{record.applicationId ?? "—"}</td>
                  <td className="py-2 pr-4">{record.userId ?? "—"}</td>
                  <td className="py-2 pr-4">{record.fraudScore ?? "—"}</td>
                  <td className="py-2 pr-4">{record.riskScore ?? "—"}</td>
                  <td className="py-2 pr-4">{record.impulsivenessScore ?? "—"}</td>
                  <td className="py-2">{new Date(record.createdAt).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </main>
  );
}
