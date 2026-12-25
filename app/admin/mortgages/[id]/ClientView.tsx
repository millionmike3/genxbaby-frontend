"use client";

import Link from "next/link";

function money(value: number | null | undefined) {
  return value == null ? "—" : `$${value.toLocaleString()}`;
}

function value(value: unknown) {
  return value === null || value === undefined || value === ""
    ? "—"
    : String(value);
}

export default function ClientView({ application }: { application: any }) {
  const borrowerName = [
    application.borrower?.firstName,
    application.borrower?.lastName,
  ].filter(Boolean).join(" ") || application.borrower?.email || "Unlinked borrower";

  const underwriting = application.underwriting;
  const latestScore = application.scoreRecords?.[0] ?? null;

  return (
    <main className="min-h-screen bg-slate-950 text-white px-6 md:px-10 py-10 space-y-8">
      <header className="space-y-3">
        <Link href="/admin/mortgages" className="text-sm text-emerald-400 hover:underline">
          ← Back to Mortgage Pipeline
        </Link>
        <h1 className="text-3xl font-bold text-emerald-400">
          Application Review
        </h1>
        <p className="text-slate-300">{borrowerName}</p>
        <p className="font-mono text-xs text-slate-500">{application.id}</p>
      </header>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <article className="rounded-xl border border-slate-800 bg-slate-900 p-5">
          <p className="text-sm text-slate-400">Loan Amount</p>
          <p className="text-2xl font-semibold">{money(application.loanAmount)}</p>
        </article>
        <article className="rounded-xl border border-slate-800 bg-slate-900 p-5">
          <p className="text-sm text-slate-400">Application Status</p>
          <p className="text-xl font-semibold">{application.status}</p>
        </article>
        <article className="rounded-xl border border-slate-800 bg-slate-900 p-5">
          <p className="text-sm text-slate-400">Origination Stage</p>
          <p className="text-xl font-semibold">{application.stage}</p>
        </article>
      </section>

      <section className="rounded-xl border border-slate-800 bg-slate-900 p-6 space-y-4">
        <h2 className="text-xl font-semibold">Application Information</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          <p><span className="text-slate-400">Borrower:</span> {borrowerName}</p>
          <p><span className="text-slate-400">Email:</span> {value(application.borrower?.email)}</p>
          <p><span className="text-slate-400">Loan Purpose:</span> {value(application.loanPurpose)}</p>
          <p><span className="text-slate-400">Loan Type:</span> {value(application.loanType)}</p>
          <p><span className="text-slate-400">Property:</span> {value(application.propertyAddress)}</p>
          <p><span className="text-slate-400">City:</span> {value(application.propertyCity)}</p>
          <p><span className="text-slate-400">Property State:</span> {value(application.propertyState)}</p>
          <p><span className="text-slate-400">Property ZIP:</span> {value(application.propertyZip)}</p>
          <p><span className="text-slate-400">Milestone:</span> {value(application.milestone)}</p>
          <p><span className="text-slate-400">Created:</span> {new Date(application.createdAt).toLocaleString()}</p>
        </div>
      </section>

      <section className="rounded-xl border border-slate-800 bg-slate-900 p-6 space-y-4">
        <h2 className="text-xl font-semibold">Recorded Underwriting Results</h2>
        {!underwriting ? (
          <p className="text-sm text-slate-400">
            No underwriting case is currently linked to this application.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <p><span className="text-slate-400">Decision:</span> {value(underwriting.decision)}</p>
            <p><span className="text-slate-400">Case Status:</span> {value(underwriting.status)}</p>
            <p><span className="text-slate-400">DTI:</span> {value(underwriting.dti)}</p>
            <p><span className="text-slate-400">LTV:</span> {value(underwriting.ltv)}</p>
            <p><span className="text-slate-400">CLTV:</span> {value(underwriting.cltv)}</p>
            <p><span className="text-slate-400">Risk Score:</span> {value(underwriting.riskScore)}</p>
            <p><span className="text-slate-400">Fraud Score:</span> {value(underwriting.fraudScore)}</p>
            <p><span className="text-slate-400">AUS Finding:</span> {value(underwriting.ausFinding)}</p>
            <p><span className="text-slate-400">Final Rate:</span> {value(underwriting.finalRate)}</p>
          </div>
        )}
      </section>

      <section className="rounded-xl border border-slate-800 bg-slate-900 p-6 space-y-4">
        <h2 className="text-xl font-semibold">Latest Recorded Scoring</h2>
        {!latestScore ? (
          <p className="text-sm text-slate-400">No score record found.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <p><span className="text-slate-400">Risk Score:</span> {value(latestScore.riskScore)}</p>
            <p><span className="text-slate-400">Fraud Score:</span> {value(latestScore.fraudScore)}</p>
            <p><span className="text-slate-400">Impulsiveness:</span> {value(latestScore.impulsivenessScore)}</p>
            <p><span className="text-slate-400">Recorded:</span> {new Date(latestScore.createdAt).toLocaleString()}</p>
          </div>
        )}
      </section>

      <p className="text-xs text-slate-500">
        This screen displays persisted application and service results. It does not initiate pricing,
        fraud scans, underwriting decisions, clear-to-close, or funding actions.
      </p>
    </main>
  );
}
