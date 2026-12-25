"use client";

import { useCallback, useEffect, useState } from "react";

type Analytics = {
  totalInvested: number;
  totalCommitted: number;
  investmentCount: number;
  dealCount: number;
  commitmentCount: number;
  fundingRequestCount: number;
  pendingFundingRequests: number;
  investmentStatuses: Record<string, number>;
  dealAllocations: {
    dealId: number;
    dealName: string;
    amount: number;
    investments: number;
  }[];
  recentFundingRequests: {
    id: string;
    amount: number;
    type: string;
    status: string;
    createdAt: string;
  }[];
};

const money = (value: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);

export default function InvestorAnalyticsPage() {
  const [data, setData] = useState<Analytics | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/investor/me/analytics/overview", {
        cache: "no-store",
      });
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Unable to load analytics.");
      }

      setData(result.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Analytics unavailable.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) {
    return <div className="p-8 text-slate-300">Loading portfolio analytics...</div>;
  }

  if (error) {
    return (
      <div className="space-y-4 p-8 text-white">
        <p className="text-red-400">{error}</p>
        <button onClick={() => void load()} className="rounded-lg bg-slate-700 px-4 py-2">
          Retry
        </button>
      </div>
    );
  }

  if (!data) return null;

  const metrics = [
    ["Total invested", money(data.totalInvested)],
    ["Total committed", money(data.totalCommitted)],
    ["Investment records", data.investmentCount],
    ["Deals invested in", data.dealCount],
    ["Commitments", data.commitmentCount],
    ["Funding requests", data.fundingRequestCount],
    ["Pending requests", data.pendingFundingRequests],
  ];

  return (
    <div className="space-y-8 text-white">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Portfolio Analytics</h1>
          <p className="mt-2 text-slate-400">
            Your investment allocations and account activity.
          </p>
        </div>
        <button
          onClick={() => void load()}
          className="rounded-lg border border-slate-700 px-4 py-2 hover:bg-slate-800"
        >
          Refresh
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map(([label, value]) => (
          <div key={label} className="rounded-xl border border-slate-700 bg-slate-900 p-5">
            <p className="text-sm text-slate-400">{label}</p>
            <p className="mt-3 text-2xl font-bold">{value}</p>
          </div>
        ))}
      </div>

      <section className="rounded-xl border border-slate-700 bg-slate-900 p-6">
        <h2 className="text-xl font-semibold">Deal allocations</h2>
        <p className="mt-1 text-sm text-slate-400">
          Invested principal by deal, not estimated market value.
        </p>

        {data.dealAllocations.length === 0 ? (
          <p className="mt-5 text-slate-400">No investment allocations recorded.</p>
        ) : (
          <div className="mt-5 space-y-5">
            {data.dealAllocations.map((deal) => {
              const share = data.totalInvested > 0
                ? (deal.amount / data.totalInvested) * 100
                : 0;

              return (
                <div key={deal.dealId}>
                  <div className="flex justify-between gap-4 text-sm">
                    <span>{deal.dealName}</span>
                    <span>{money(deal.amount)}</span>
                  </div>
                  <div className="mt-2 h-2 rounded-full bg-slate-800">
                    <div
                      className="h-2 rounded-full bg-emerald-400"
                      style={{ width: `${share}%` }}
                    />
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {share.toFixed(1)}% allocation · {deal.investments} record(s)
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="rounded-xl border border-slate-700 bg-slate-900 p-6">
        <h2 className="text-xl font-semibold">Investment statuses</h2>
        {Object.entries(data.investmentStatuses).length === 0 ? (
          <p className="mt-4 text-slate-400">No investment status data.</p>
        ) : (
          Object.entries(data.investmentStatuses).map(([status, count]) => (
            <div key={status} className="flex justify-between border-b border-slate-800 py-3">
              <span>{status}</span>
              <span>{count}</span>
            </div>
          ))
        )}
      </section>

      <section className="rounded-xl border border-slate-700 bg-slate-900 p-6">
        <h2 className="text-xl font-semibold">Recent funding requests</h2>
        {data.recentFundingRequests.length === 0 ? (
          <p className="mt-4 text-slate-400">No funding requests recorded.</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-slate-400">
                <tr>
                  <th className="py-3">Date</th>
                  <th>Type</th>
                  <th>Amount</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {data.recentFundingRequests.map((request) => (
                  <tr key={request.id} className="border-t border-slate-800">
                    <td className="py-3">{new Date(request.createdAt).toLocaleDateString()}</td>
                    <td>{request.type}</td>
                    <td>{money(request.amount)}</td>
                    <td>{request.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="mt-4 text-xs text-slate-500">
          Requests do not represent completed transfers. Invested principal is not a verified valuation or return.
        </p>
      </section>
    </div>
  );
}
