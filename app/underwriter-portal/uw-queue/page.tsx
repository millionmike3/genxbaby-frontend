"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";

type QueueApplication = {
  id: string;
  createdAt: string;
  status: string;
  milestone: string;
  loanAmount: number | null;
  loanPurpose: string | null;
  propertyAddress: string | null;
  propertyCity: string | null;
  propertyState: string | null;
  propertyZip: string | null;
  propertyType: string | null;
  occupancy: string | null;
  underwriting: {
    id: string;
    status: string;
  } | null;
  borrower: {
    id: string;
    firstName: string;
    lastName: string;
    fullName: string | null;
    email: string;
    phone: string | null;
  } | null;
};

function formatCurrency(value: number | null) {
  if (value === null) return "—";

  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

function formatDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export default function UWQueuePage() {
  const [applications, setApplications] = useState<QueueApplication[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadQueue = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/underwriter/queue", {
        method: "GET",
        cache: "no-store",
        credentials: "same-origin",
      });

      const result = await response.json();

      if (!response.ok || !result.success || !Array.isArray(result.data)) {
        throw new Error(result.error || "Unable to load applications.");
      }

      setApplications(result.data as QueueApplication[]);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load applications."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadQueue();
  }, [loadQueue]);

  const filteredApplications = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) return applications;

    return applications.filter((application) => {
      const borrowerName =
        application.borrower?.fullName ||
        [
          application.borrower?.firstName,
          application.borrower?.lastName,
        ]
          .filter(Boolean)
          .join(" ");

      const searchable = [
        application.id,
        borrowerName,
        application.borrower?.email,
        application.propertyAddress,
        application.propertyCity,
        application.propertyState,
        application.status,
        application.underwriting?.id,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return searchable.includes(term);
    });
  }, [applications, search]);

  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">
            Underwriting Queue
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            Submitted borrower applications awaiting underwriting review.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadQueue()}
          disabled={loading}
          className="rounded-lg border border-slate-600 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700 disabled:opacity-50"
        >
          {loading ? "Refreshing..." : "Refresh Queue"}
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-700 bg-slate-800/70 p-4">
          <p className="text-sm text-slate-400">Applications Loaded</p>
          <p className="mt-1 text-2xl font-semibold text-white">
            {applications.length}
          </p>
        </div>

        <div className="rounded-xl border border-slate-700 bg-slate-800/70 p-4">
          <p className="text-sm text-slate-400">Awaiting First Review</p>
          <p className="mt-1 text-2xl font-semibold text-white">
            {applications.filter((item) => !item.underwriting).length}
          </p>
        </div>

        <div className="rounded-xl border border-slate-700 bg-slate-800/70 p-4">
          <p className="text-sm text-slate-400">Cases Opened</p>
          <p className="mt-1 text-2xl font-semibold text-white">
            {applications.filter((item) => item.underwriting).length}
          </p>
        </div>
      </div>

      <div>
        <label
          htmlFor="queue-search"
          className="mb-2 block text-sm font-medium text-slate-300"
        >
          Search applications
        </label>
        <input
          id="queue-search"
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Application ID, borrower, email, or property..."
          className="w-full rounded-lg border border-slate-600 bg-slate-800 px-4 py-3 text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
        />
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-500/40 bg-red-950/40 p-4 text-sm text-red-200"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-xl border border-slate-700 bg-slate-800/50 p-8 text-center text-slate-300">
          Loading submitted applications...
        </div>
      ) : filteredApplications.length === 0 ? (
        <div className="rounded-xl border border-slate-700 bg-slate-800/50 p-8 text-center">
          <p className="font-semibold text-white">
            {applications.length === 0
              ? "No submitted applications found."
              : "No applications match your search."}
          </p>
          <p className="mt-2 text-sm text-slate-400">
            New borrower submissions will appear here automatically when you
            refresh the queue.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-700">
          <table className="min-w-full divide-y divide-slate-700 text-left">
            <thead className="bg-slate-800 text-xs uppercase tracking-wide text-slate-400">
              <tr>
                <th className="px-4 py-3">Borrower / Application</th>
                <th className="px-4 py-3">Loan</th>
                <th className="px-4 py-3">Property</th>
                <th className="px-4 py-3">Submitted</th>
                <th className="px-4 py-3">Underwriting</th>
                <th className="px-4 py-3">Action</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-700 bg-slate-900/50">
              {filteredApplications.map((application) => {
                const borrowerName =
                  application.borrower?.fullName ||
                  [
                    application.borrower?.firstName,
                    application.borrower?.lastName,
                  ]
                    .filter(Boolean)
                    .join(" ") ||
                  "Borrower information unavailable";

                const property = [
                  application.propertyAddress,
                  application.propertyCity,
                  application.propertyState,
                  application.propertyZip,
                ]
                  .filter(Boolean)
                  .join(", ");

                return (
                  <tr
                    key={application.id}
                    className="align-top hover:bg-slate-800/60"
                  >
                    <td className="px-4 py-4">
                      <p className="font-semibold text-white">
                        {borrowerName}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        {application.borrower?.email || "No email"}
                      </p>
                      <p className="mt-1 break-all font-mono text-xs text-slate-500">
                        {application.id}
                      </p>
                    </td>

                    <td className="px-4 py-4 text-sm text-slate-200">
                      <p>{formatCurrency(application.loanAmount)}</p>
                      <p className="mt-1 text-xs text-slate-400">
                        {application.loanPurpose || "Purpose not specified"}
                      </p>
                    </td>

                    <td className="px-4 py-4 text-sm text-slate-300">
                      {property || "Property not provided"}
                      {application.propertyType && (
                        <p className="mt-1 text-xs text-slate-500">
                          {application.propertyType}
                        </p>
                      )}
                    </td>

                    <td className="whitespace-nowrap px-4 py-4 text-sm text-slate-300">
                      {formatDate(application.createdAt)}
                    </td>

                    <td className="px-4 py-4">
                      {application.underwriting ? (
                        <>
                          <span className="inline-flex rounded-full bg-blue-500/15 px-2.5 py-1 text-xs font-semibold text-blue-300">
                            {application.underwriting.status}
                          </span>
                          <p className="mt-2 break-all font-mono text-xs text-slate-400">
                            {application.underwriting.id}
                          </p>
                        </>
                      ) : (
                        <span className="inline-flex rounded-full bg-amber-500/15 px-2.5 py-1 text-xs font-semibold text-amber-300">
                          Not opened
                        </span>
                      )}
                    </td>

                    <td className="px-4 py-4">
                      <Link
                        href={`/underwriter-portal/applications/${encodeURIComponent(
                          application.id
                        )}`}
                        className="inline-flex whitespace-nowrap rounded-lg bg-blue-600 px-3 py-2 text-sm font-semibold text-white hover:bg-blue-500"
                      >
                        Open Application
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
