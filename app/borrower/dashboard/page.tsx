"use client";

import { useEffect, useState } from "react";

type Borrower = {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  createdAt: string;
};

type Score = {
  id: string;
  fraudScore: number | null;
  riskScore: number | null;
  impulsivenessScore: number | null;
  signals: unknown;
  createdAt: string;
};

type Underwriting = {
  dti: number | null;
  decision: string | null;
  status: string;
  riskScore: number | null;
  fraudScore: number | null;
  ausFinding: string | null;
};

type Application = {
  id: string;
  loanAmount: number | null;
  loanPurpose: string | null;
  incomeMonthly: number | null;
  incomeAnnual: number | null;
  employer: string | null;
  pitiMonthly: number | null;
  propertyCity: string | null;
  status: string;
  milestone: string;
  stage: string;
  createdAt: string;
  underwriting: Underwriting | null;
  ScoringResult: Score | null;
};

type DashboardResponse = {
  success: boolean;
  borrower: Borrower;
  applications: Application[];
  latestApplication: Application | null;
  latestScore: Score | null;
};

function formatCurrency(value: number | null | undefined) {
  if (value == null) return "Not provided";
  return `$${value.toLocaleString()}`;
}

function formatPercent(value: number | null | undefined) {
  if (value == null) return "Not available";
  return `${value.toFixed(1)}%`;
}

function decisionColor(decision: string) {
  const normalized = decision.toLowerCase();

  if (normalized.includes("approved")) return "text-[#3CF46B]";
  if (normalized.includes("declined") || normalized.includes("denied"))
    return "text-red-500";
  if (normalized.includes("suspend") || normalized.includes("refer"))
    return "text-yellow-400";

  return "text-slate-300";
}

function Gauge({
  label,
  value,
  max,
}: {
  label: string;
  value: number | null;
  max: number;
}) {
  const pct =
    value == null ? 0 : Math.min(100, Math.max(0, (value / max) * 100));

  return (
    <div className="space-y-1">
      <div className="flex justify-between gap-3">
        <p className="text-xs text-slate-400">{label}</p>
        <p className="text-xs text-slate-300">
          {value == null ? "Not available" : value}
        </p>
      </div>
      <div className="w-full h-3 bg-neutral-800 rounded-full overflow-hidden">
        <div
          className="h-full bg-[#3CF46B] transition-all"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

export default function BorrowerDashboardPage() {
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/api/borrower/dashboard", {
          method: "GET",
          credentials: "include",
        });

        const json = await res.json();

        if (!res.ok) {
          setError(json.error || "Failed to load dashboard");
        } else {
          setData(json);
        }
      } catch {
        setError("Failed to load dashboard");
      } finally {
        setLoading(false);
      }
    }

    void load();
  }, []);

  const borrower = data?.borrower ?? null;
  const app = data?.latestApplication ?? null;
  const score = data?.latestScore ?? null;

  const decision =
    app?.underwriting?.decision ||
    app?.underwriting?.status ||
    "Pending";

  if (loading) {
    return (
      <div className="min-h-screen bg-black text-white flex items-center justify-center">
        <p className="text-slate-300">Loading dashboard...</p>
      </div>
    );
  }

  if (error || !borrower) {
    return (
      <div className="min-h-screen bg-black text-white flex items-center justify-center">
        <p className="text-red-500 text-sm">{error || "Unauthorized"}</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white pt-20 px-4 md:px-8 space-y-10">
      <section className="bg-neutral-900 border border-neutral-700 rounded-xl p-5">
        <h2 className="text-xl font-semibold text-[#3CF46B] mb-3">
          Borrower Profile
        </h2>
        <div className="space-y-2 text-sm text-slate-200">
          <p>
            <span className="text-slate-400">Name:</span>{" "}
            {[borrower.firstName, borrower.lastName].filter(Boolean).join(" ") ||
              borrower.email}
          </p>
          <p>
            <span className="text-slate-400">Email:</span> {borrower.email}
          </p>
          <p>
            <span className="text-slate-400">Member Since:</span>{" "}
            {new Date(borrower.createdAt).toLocaleDateString()}
          </p>
        </div>
      </section>

      <div className="grid gap-6 md:grid-cols-3">
        <section className="md:col-span-2 bg-neutral-900 border border-neutral-700 rounded-xl p-5">
          <h2 className="text-lg font-semibold text-[#3CF46B] mb-3">
            Latest Application
          </h2>

          {app ? (
            <div className="space-y-2 text-sm text-slate-200">
              <div className="flex justify-between gap-4">
                <span>Application ID</span>
                <span className="font-semibold break-all">{app.id}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span>Loan Amount</span>
                <span className="font-semibold">
                  {formatCurrency(app.loanAmount)}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span>Loan Purpose</span>
                <span className="font-semibold">
                  {app.loanPurpose || "Not provided"}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span>Monthly Income</span>
                <span className="font-semibold">
                  {formatCurrency(app.incomeMonthly)}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span>Employer</span>
                <span className="font-semibold">
                  {app.employer || "Not provided"}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span>Monthly Housing Payment</span>
                <span className="font-semibold">
                  {formatCurrency(app.pitiMonthly)}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span>City</span>
                <span className="font-semibold">
                  {app.propertyCity || "Not provided"}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span>DTI</span>
                <span className="font-semibold">
                  {formatPercent(app.underwriting?.dti ?? null)}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span>Milestone</span>
                <span className="font-semibold">{app.milestone}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span>Status</span>
                <span className="font-semibold">{app.status}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span>Origination Stage</span>
                <span className="font-semibold">{app.stage}</span>
              </div>
            </div>
          ) : (
            <p className="text-sm text-slate-400">No applications yet.</p>
          )}

          <div className="mt-4">
            <a
              href="/borrower-app/application/start"
              className="inline-flex items-center justify-center bg-[#3CF46B] text-black font-semibold px-4 py-2 rounded-lg hover:bg-[#32d05f] transition text-sm"
            >
              Start New Application
            </a>
          </div>
        </section>

        <section className="bg-neutral-900 border border-neutral-700 rounded-xl p-5 space-y-4">
          <h2 className="text-lg font-semibold text-[#3CF46B]">
            Underwriting Scores
          </h2>

          {score ? (
            <>
              <Gauge label="Risk Score" value={score.riskScore} max={850} />
              <Gauge label="Fraud Score" value={score.fraudScore} max={200} />
              <Gauge
                label="Behavior Score"
                value={score.impulsivenessScore}
                max={150}
              />
            </>
          ) : (
            <p className="text-sm text-slate-400">
              No scoring result has been recorded for this application.
            </p>
          )}

          <div className="mt-4 border-t border-neutral-700 pt-3">
            <p className="text-xs text-slate-400 mb-1">
              Underwriting Decision
            </p>
            <p className={`text-sm font-semibold ${decisionColor(decision)}`}>
              {decision}
            </p>
            {app?.underwriting?.ausFinding && (
              <p className="text-xs text-slate-400 mt-2">
                AUS Finding: {app.underwriting.ausFinding}
              </p>
            )}
          </div>
        </section>
      </div>

      <section className="bg-neutral-900 border border-neutral-700 rounded-xl p-5">
        <h2 className="text-lg font-semibold text-[#3CF46B] mb-3">
          Fraud Review
        </h2>
        {score?.fraudScore != null ? (
          <p className="text-sm text-slate-200">
            Recorded fraud score: {score.fraudScore}
          </p>
        ) : (
          <p className="text-sm text-slate-400">
            No fraud score has been recorded.
          </p>
        )}
        <p className="text-xs text-slate-400 mt-2">
          This dashboard displays recorded scoring data. Fraud findings and
          review decisions are determined by the backend workflow.
        </p>
      </section>

      <section className="bg-neutral-900 border border-neutral-700 rounded-xl p-5">
        <h2 className="text-lg font-semibold text-[#3CF46B] mb-3">
          Documents Required
        </h2>
        <ul className="list-disc list-inside text-sm text-slate-200 space-y-1">
          <li>Government ID</li>
          <li>Paystubs (last 30 days)</li>
          <li>Bank Statements (last 60 days)</li>
          <li>W-2 or 1099</li>
          <li>Utility Bill (proof of address)</li>
        </ul>
        <p className="text-xs text-slate-400 mt-3">
          Uploading documents will speed up underwriting and reduce fraud risk.
        </p>
      </section>

      <section className="bg-neutral-900 border border-neutral-700 rounded-xl p-5">
        <h2 className="text-lg font-semibold text-[#3CF46B] mb-3">
          Application Timeline
        </h2>

        {data?.applications?.length ? (
          <div className="space-y-4">
            {data.applications.map((application) => (
              <div
                key={application.id}
                className="border-b border-neutral-700 pb-3"
              >
                <p className="text-sm text-slate-200">
                  <span className="font-semibold">
                    {formatCurrency(application.loanAmount)}
                  </span>{" "}
                  requested on{" "}
                  {new Date(application.createdAt).toLocaleDateString()}
                </p>
                <p className="text-xs text-slate-400">
                  Status: {application.status} · Milestone:{" "}
                  {application.milestone}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-slate-400">No past applications.</p>
        )}
      </section>
    </div>
  );
}
