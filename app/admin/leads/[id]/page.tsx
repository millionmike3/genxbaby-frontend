import { getPrisma } from "@/lib/prisma";
import { ScoringDAL } from "@/lib/dal/scoring";
import { classify } from "@/lib/scoring";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function LeadDetailPage({ params }: PageProps) {
  const { id } = await params;
  const prisma = await getPrisma();
  const lead = await prisma.lead.findUnique({ where: { id } });

  if (!lead) {
    return <main className="p-6"><h1 className="text-xl font-semibold">Lead not found</h1></main>;
  }

  if (!lead.userId) {
    return <main className="p-6"><h1 className="text-xl font-semibold">Lead has no associated user</h1></main>;
  }

  const scores = await ScoringDAL.getScoresForUser(lead.userId);
  const latest = scores[0] ?? null;

  return (
    <main className="p-6 space-y-8">
      <header>
        <h1 className="text-2xl font-bold">Lead Detail</h1>
        <p className="text-slate-400 text-sm">{lead.email}</p>
      </header>

      <section className="border border-slate-800 rounded-xl p-6 bg-slate-900/70">
        <h2 className="text-lg font-semibold mb-4">Behavior & Risk</h2>
        {!latest ? (
          <p className="text-slate-400 text-sm">No scoring data available.</p>
        ) : (
          <div className="space-y-3 text-sm text-slate-200">
            <p><strong>Fraud Score:</strong> {latest.fraudScore ?? "—"}</p>
            <p><strong>Risk Score:</strong> {latest.riskScore ?? "—"}</p>
            <p><strong>Impulsiveness Score:</strong> {latest.impulsivenessScore ?? "—"}</p>
            <p><strong>Classification:</strong> {classify(latest.impulsivenessScore ?? 0, "RISK")}</p>
            <p><strong>Timestamp:</strong> {new Date(latest.createdAt).toLocaleString()}</p>
            <a href={`/admin/leads/${id}/behavior`} className="text-blue-400 hover:underline">
              View full behavior history →
            </a>
          </div>
        )}
      </section>
    </main>
  );
}
