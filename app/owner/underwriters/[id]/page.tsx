import { getPrisma } from "@/lib/prisma";
import { integrateUPI } from "@/app/owner/underwriting/utils/upiIntegrator";
import { computeUPIDrift } from "@/app/owner/underwriting/utils/upiDrift";
import { computeUPIReplay } from "@/app/owner/underwriting/utils/upiReplay";

import UnderwriterUPIScoreCard from "@/app/owner/underwriting/components/UnderwriterUPIScoreCard";
import UnderwriterRiskAlignmentChart from "@/app/owner/underwriting/components/UnderwriterRiskAlignmentChart";
import UnderwriterFraudAlignmentChart from "@/app/owner/underwriting/components/UnderwriterFraudAlignmentChart";
import UnderwriterPerformanceDashboard from "@/app/owner/underwriting/components/UnderwriterPerformanceDashboard";
import UnderwriterDriftChart from "@/app/owner/underwriting/components/UnderwriterDriftChart";
import UnderwriterReplayTimeline from "@/app/owner/underwriting/components/UnderwriterReplayTimeline";

export default async function UnderwriterProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: underwriterId } = await params;
  const prisma = await getPrisma();
  const upi = await integrateUPI(prisma);

  const score = upi.upiScores.find((u) => u.underwriterId === underwriterId);
  const base = upi.baseMetrics.find((u) => u.underwriterId === underwriterId);
  const accuracy = upi.accuracyMetrics.find((u) => u.underwriterId === underwriterId);
  const bias = upi.biasMetrics.find((u) => u.underwriterId === underwriterId);
  const risk = upi.riskMetrics.find((u) => u.underwriterId === underwriterId);
  const fraud = upi.fraudMetrics.find((u) => u.underwriterId === underwriterId);

  const decisions = await prisma.underwriterDecision.findMany({
    where: { underwriterId },
    orderBy: { createdAt: "desc" },
    include: {
      application: {
        select: {
          id: true,
          aiScoring: true,
          ScoringResult: true,
          underwriting: true,
          borrower: true,
          borrowerProperty: true,
        },
      },
    },
  });

  const replayRecords = decisions.map((record) => ({
    underwriterId: record.underwriterId,
    decision: record.decision,
    riskScore:
      record.application.underwriting?.riskScore ??
      record.application.ScoringResult?.riskScore ??
      0,
    fraudScore:
      record.application.underwriting?.fraudScore ??
      record.application.ScoringResult?.fraudScore ??
      0,
    fico: record.application.aiScoring[0]?.fico ?? null,
    income: record.application.aiScoring[0]?.income ?? null,
    propertyType: record.application.aiScoring[0]?.propertyType ?? null,
    decisionTimeMs: record.decisionTimeMs,
    createdAt: record.createdAt,
  }));

  const drift = computeUPIDrift(replayRecords);
  const replay = computeUPIReplay(replayRecords);

  const underwriterDrift = drift.filter(
    (item) => item.underwriterId === underwriterId
  );
  const underwriterReplay = replay.filter(
    (item) => item.underwriterId === underwriterId
  );

  return (
    <div className="p-8 space-y-10">
      <h1 className="text-3xl font-bold text-[#4EE38A] mb-4">
        Underwriter Profile: {underwriterId}
      </h1>

      <UnderwriterUPIScoreCard data={score ? [score] : []} />
      <UnderwriterPerformanceDashboard data={base ? [base] : []} />
      <UnderwriterRiskAlignmentChart data={risk ? [risk] : []} />
      <UnderwriterFraudAlignmentChart data={fraud ? [fraud] : []} />
      <UnderwriterDriftChart data={underwriterDrift} />
      <UnderwriterReplayTimeline data={{ frames: underwriterReplay }} />

      <div className="border border-slate-800 bg-slate-900 rounded-lg p-6">
        <h2 className="text-xl font-bold text-[#4EE38A] mb-4">Accuracy</h2>
        <p className="text-slate-300 text-lg">
          {accuracy ? `${accuracy.accuracy.toFixed(1)}%` : "—"}
        </p>
      </div>

      <div className="border border-slate-800 bg-slate-900 rounded-lg p-6">
        <h2 className="text-xl font-bold text-[#4EE38A] mb-4">Bias Indicators</h2>
        <table className="w-full text-sm text-slate-300">
          <thead>
            <tr className="border-b border-slate-700">
              <th className="py-2 text-left">FICO Bias</th>
              <th className="py-2 text-left">Income Bias</th>
              <th className="py-2 text-left">Property Bias</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-slate-800">
              <td className="py-2">{bias?.ficoBias.toFixed(1) ?? "—"}</td>
              <td className="py-2">{bias?.incomeBias.toFixed(1) ?? "—"}</td>
              <td className="py-2">{bias?.propertyBias.toFixed(1) ?? "—"}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="border border-slate-800 bg-slate-900 rounded-lg p-6">
        <h2 className="text-xl font-bold text-[#4EE38A] mb-4">Decision History</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-slate-300">
            <thead>
              <tr className="border-b border-slate-700">
                <th className="py-2 text-left">Application</th>
                <th className="py-2 text-left">Decision</th>
                <th className="py-2 text-left">Risk</th>
                <th className="py-2 text-left">Fraud</th>
                <th className="py-2 text-left">Borrower</th>
                <th className="py-2 text-left">Property</th>
                <th className="py-2 text-left">Date</th>
              </tr>
            </thead>
            <tbody>
              {decisions.map((d) => (
                <tr key={d.id} className="border-b border-slate-800">
                  <td className="py-2">{d.application.id}</td>
                  <td className="py-2">{d.decision}</td>
                  <td className="py-2">
                    {d.application.underwriting?.riskScore ??
                      d.application.ScoringResult?.riskScore ??
                      "—"}
                  </td>
                  <td className="py-2">
                    {d.application.underwriting?.fraudScore ??
                      d.application.ScoringResult?.fraudScore ??
                      "—"}
                  </td>
                  <td className="py-2">
                    {d.application.borrower?.firstName ?? ""}{" "}
                    {d.application.borrower?.lastName ?? ""}
                  </td>
                  <td className="py-2">
                    {d.application.borrowerProperty?.[0]?.propertyAddress ?? "—"}
                  </td>
                  <td className="py-2">
                    {new Date(d.createdAt).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
