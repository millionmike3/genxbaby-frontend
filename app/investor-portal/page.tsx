"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Dashboard = {
  success: boolean;
  onboardingRequired: boolean;
  onboardingStatus: string | null;
  accessRestricted: boolean;
  investor: {
    id: string;
    name: string;
    email: string | null;
    investorPotentialScore: number;
    investorPotentialBand: string;
  } | null;
  summary: {
    investmentCount: number;
    totalInvested: number;
    commitmentCount: number;
    totalCommitted: number;
    pendingFunding: number;
  } | null;
  investments: Array<{
    id: string;
    dealId: number;
    amount: number;
    status: string;
    createdAt: string;
  }>;
  commitments: Array<{
    id: number;
    amount: number;
    status: string;
    createdAt: string;
  }>;
  fundingRequests: Array<{
    id: string;
    amount: number;
    type: string;
    status: string;
    createdAt: string;
  }>;
};

const money = (value: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value || 0);

const links = [
  { label: "Portfolio", href: "/investor-portal/portfolio", detail: "Review your investment portfolio." },
  { label: "Holdings", href: "/investor-portal/holdings", detail: "View your current holdings." },
  { label: "Commitments", href: "/investor-portal/commitments", detail: "Track committed capital." },
  { label: "Funding", href: "/investor-portal/funding", detail: "Review funding activity." },
  { label: "Transactions", href: "/investor-portal/transactions", detail: "Review investment transactions." },
  { label: "Performance", href: "/investor-portal/performance", detail: "Review available performance information." },
  { label: "Documents", href: "/investor-portal/documents", detail: "Access investment documents." },
  { label: "Notifications", href: "/investor-portal/notifications", detail: "Review account notifications." },
];

export default function InvestorDashboard() {
  const [data, setData] = useState<Dashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      try {
        const response = await fetch("/api/investor/dashboard", {
          method: "GET",
          cache: "no-store",
        });
        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.error || "Unable to load dashboard.");
        }

        if (active) setData(result);
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Unable to load dashboard."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadDashboard();

    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return <div className="p-6 text-slate-300">Loading investor dashboard…</div>;
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-500/30 bg-red-950/20 p-5 text-red-200">
        {error}
      </div>
    );
  }

  if (!data?.investor || data.onboardingRequired) {
    return (
      <section className="rounded-2xl border border-slate-700 bg-[#0c131d] p-8 text-white">
        <h1 className="text-2xl font-semibold">Complete investor onboarding</h1>
        <p className="mt-3 text-slate-300">
          Complete your investor profile and onboarding application before accessing investment services.
        </p>
        <Link
          href="/investor-portal/profile"
          className="mt-5 inline-flex rounded-lg bg-emerald-500 px-5 py-3 font-semibold text-slate-950"
        >
          Open investor profile
        </Link>
      </section>
    );
  }

  if (data.accessRestricted || data.onboardingStatus !== "APPROVED") {
    const rejected = data.onboardingStatus === "REJECTED";

    return (
      <section className="rounded-2xl border border-slate-700 bg-[#0c131d] p-8 text-white">
        <p className="text-sm font-medium uppercase tracking-wider text-emerald-400">
          Investor account review
        </p>
        <h1 className="mt-2 text-2xl font-semibold">
          {rejected ? "Onboarding application not approved" : "Application under review"}
        </h1>
        <p className="mt-3 text-slate-300">
          {rejected
            ? "Your investor onboarding application was not approved. Please contact the administrator for clarification and next steps."
            : "Your onboarding application is awaiting administrator review. Investment workspace access will become available after approval."}
        </p>
        <p className="mt-4 text-sm text-slate-400">
          Status: {data.onboardingStatus ?? "NOT SUBMITTED"}
        </p>
        {rejected && (
          <Link
            href="/investor-portal/profile"
            className="mt-5 inline-flex rounded-lg border border-slate-600 px-5 py-3 font-semibold text-white"
          >
            Review investor profile
          </Link>
        )}
      </section>
    );
  }

  const summary = data.summary;

  const metrics = [
    { label: "Total invested", value: money(summary?.totalInvested ?? 0) },
    { label: "Committed capital", value: money(summary?.totalCommitted ?? 0) },
    { label: "Pending funding", value: money(summary?.pendingFunding ?? 0) },
    { label: "Investment records", value: String(summary?.investmentCount ?? 0) },
  ];

  return (
    <div className="space-y-8 text-white">
      <header>
        <p className="text-sm font-medium uppercase tracking-[0.18em] text-emerald-400">
          Investment management
        </p>
        <h1 className="mt-2 text-3xl font-bold">
          Welcome, {data.investor.name}
        </h1>
        <p className="mt-2 text-slate-400">
          Your investment activity, commitments, and account resources.
        </p>
      </header>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map((metric) => (
          <article
            key={metric.label}
            className="rounded-xl border border-slate-800 bg-[#0c131d] p-5"
          >
            <p className="text-sm text-slate-400">{metric.label}</p>
            <p className="mt-3 text-2xl font-semibold text-emerald-300">
              {metric.value}
            </p>
          </article>
        ))}
      </section>

      <section>
        <h2 className="mb-4 text-xl font-semibold">Investment workspace</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {links.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-xl border border-slate-800 bg-[#0c131d] p-5 transition hover:border-emerald-500/60"
            >
              <h3 className="font-semibold text-white">{item.label}</h3>
              <p className="mt-2 text-sm text-slate-400">{item.detail}</p>
              <span className="mt-4 inline-block text-sm font-medium text-emerald-400">
                Open workspace →
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="rounded-xl border border-slate-800 bg-[#0c131d] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-semibold">Recent investment activity</h2>
          <Link
            href="/investor-portal/transactions"
            className="text-sm text-emerald-400 hover:text-emerald-300"
          >
            View transactions
          </Link>
        </div>

        {data.investments.length === 0 ? (
          <p className="mt-5 text-sm text-slate-400">
            No investment records are currently associated with this account.
          </p>
        ) : (
          <div className="mt-4 divide-y divide-slate-800">
            {data.investments.slice(0, 5).map((investment) => (
              <div
                key={investment.id}
                className="flex flex-wrap items-center justify-between gap-3 py-4"
              >
                <div>
                  <p className="font-medium">Investment #{investment.dealId}</p>
                  <p className="text-xs text-slate-500">
                    {new Date(investment.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-semibold">{money(investment.amount)}</p>
                  <p className="text-xs text-slate-400">{investment.status}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}


