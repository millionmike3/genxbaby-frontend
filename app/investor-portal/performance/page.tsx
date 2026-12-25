import { auth } from "@/lib/auth";
import { getPrisma } from "@/lib/db/prisma";
import { InvestorPerformanceChart } from "../_components/InvestorCharts";

type PerformanceMetrics = {
  irr?: number | string;
  volatility?: number | string;
  sharpe?: number | string;
  maxDrawdown?: number | string;
};

function readMetrics(value: unknown): PerformanceMetrics {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return {};
  }

  const source = value as Record<string, unknown>;
  const result: PerformanceMetrics = {};

  for (const key of ["irr", "volatility", "sharpe", "maxDrawdown"] as const) {
    const metric = source[key];

    if (
      typeof metric === "number" ||
      (typeof metric === "string" && metric.trim() !== "")
    ) {
      result[key] = metric;
    }
  }

  return result;
}

function formatMetric(value: number | string | undefined) {
  if (value === undefined) return "—";

  if (typeof value === "number") {
    return Number.isFinite(value) ? `${(value * 100).toFixed(2)}%` : "—";
  }

  return value;
}

export default async function InvestorPerformancePage() {
  const session = await auth();

  if (!session || session.role !== "INVESTOR" || !session.userId) {
    throw new Error("Not authorized");
  }

  const prisma = await getPrisma();

  const investor = await prisma.investor.findFirst({
    where: { userId: session.userId },
    select: { id: true },
  });

  if (!investor) {
    return (
      <div className="p-8 text-slate-200">
        Complete your investor profile to access performance.
      </div>
    );
  }

  const onboarding = await prisma.investorOnboarding.findFirst({
    where: { investorId: investor.id },
    orderBy: { createdAt: "desc" },
    select: { status: true },
  });

  if (onboarding?.status !== "APPROVED") {
    return (
      <div className="p-8 text-slate-200">
        Performance information is available after investor onboarding approval.
      </div>
    );
  }

  const snapshots = await prisma.investorPerformanceSnapshot.findMany({
    where: { investorId: investor.id },
    orderBy: { createdAt: "asc" },
    take: 12,
  });

  const latestSnapshot = snapshots[snapshots.length - 1];
  const metrics = readMetrics(latestSnapshot?.metrics);

  const chartData = snapshots.map((snapshot) => {
    const snapshotMetrics = readMetrics(snapshot.metrics);

    return {
      label: snapshot.createdAt.toLocaleDateString(),
      irr: typeof snapshotMetrics.irr === "number" ? snapshotMetrics.irr : 0,
      volatility:
        typeof snapshotMetrics.volatility === "number"
          ? snapshotMetrics.volatility
          : 0,
    };
  });

  const cards = [
    { label: "IRR", value: metrics.irr },
    { label: "Volatility", value: metrics.volatility },
    { label: "Sharpe Ratio", value: metrics.sharpe },
    { label: "Max Drawdown", value: metrics.maxDrawdown },
  ];

  return (
    <div className="space-y-10">
      <div>
        <h1 className="mb-4 text-4xl font-bold">Performance</h1>
        <p className="text-lg text-slate-300">
          Your recorded portfolio performance metrics and historical trends.
        </p>
      </div>

      {snapshots.length === 0 ? (
        <div className="rounded-xl border border-slate-700 bg-slate-800/60 p-6 text-slate-300">
          No performance snapshots are available yet.
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {cards.map((card) => (
              <div
                key={card.label}
                className="rounded-xl border border-slate-700 bg-slate-800/60 p-6"
              >
                <h3 className="text-sm text-slate-300">{card.label}</h3>
                <p className="mt-2 text-3xl font-semibold">
                  {formatMetric(card.value)}
                </p>
              </div>
            ))}
          </div>

          <InvestorPerformanceChart data={chartData} />
        </>
      )}
    </div>
  );
}
