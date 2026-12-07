"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";

type DataRecord = Record<string, unknown>;

type UnderwriterNote = {
  id: string;
  text: string;
  author: string;
  role: string;
  createdAt: string;
};

type DetailResponse = {
  application: DataRecord;
  underwritingCase: DataRecord;
  form1003: {
    profile: DataRecord | null;
    employment: DataRecord[];
    income: DataRecord | null;
    assets: DataRecord | null;
    liabilities: DataRecord | null;
    property: DataRecord | null;
    declarations: DataRecord | null;
  };
  notes: UnderwriterNote[];
};

function record(value: unknown): DataRecord {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as DataRecord)
    : {};
}

function displayLabel(value: string) {
  return value
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatValue(value: unknown): string {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "number") {
    return new Intl.NumberFormat("en-US", {
      maximumFractionDigits: 2,
    }).format(value);
  }
  if (Array.isArray(value)) {
    return value.length ? value.map(formatValue).join(", ") : "—";
  }
  if (typeof value === "object") {
    return JSON.stringify(value);
  }

  const text = String(value);
  if (/^\d{4}-\d{2}-\d{2}T/.test(text)) {
    const date = new Date(text);
    if (!Number.isNaN(date.getTime())) {
      return date.toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
    }
  }
  return text;
}

function formatCurrency(value: unknown) {
  if (typeof value !== "number") return "—";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

function formatDate(value: unknown) {
  if (typeof value !== "string") return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function DataSection({
  title,
  data,
}: {
  title: string;
  data: DataRecord | null | undefined;
}) {
  const hiddenKeys = /^(id|borrowerId|applicationId|ssn|socialSecurityNumber|dateOfBirth|dob|full1003Json)$/i;
  const entries = Object.entries(record(data)).filter(
    ([key, value]) =>
      !hiddenKeys.test(key) &&
      value !== null &&
      value !== undefined &&
      value !== ""
  );

  return (
    <section className="rounded-xl border border-slate-700 bg-slate-800/60 p-5">
      <h2 className="mb-4 text-lg font-semibold text-white">{title}</h2>
      {entries.length === 0 ? (
        <p className="text-sm text-slate-500">No information provided.</p>
      ) : (
        <dl className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
          {entries.map(([key, value]) => (
            <div key={key} className="min-w-0">
              <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                {displayLabel(key)}
              </dt>
              <dd className="mt-1 break-words text-sm text-slate-200">
                {formatValue(value)}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}

export default function UnderwriterApplicationPage() {
  const params = useParams<{ applicationId: string }>();
  const applicationId = params.applicationId;

  const [data, setData] = useState<DetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [noteText, setNoteText] = useState("");
  const [savingNote, setSavingNote] = useState(false);
  const [noteError, setNoteError] = useState("");
  const [noteSuccess, setNoteSuccess] = useState("");

  const loadApplication = useCallback(async () => {
    if (!applicationId) return;

    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        `/api/underwriter/applications/${encodeURIComponent(applicationId)}`,
        {
          method: "GET",
          cache: "no-store",
          credentials: "same-origin",
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success || !result.data) {
        throw new Error(result.error || "Unable to load this application.");
      }

      setData(result.data as DetailResponse);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load this application."
      );
    } finally {
      setLoading(false);
    }
  }, [applicationId]);

  useEffect(() => {
    void loadApplication();
  }, [loadApplication]);

  async function saveNote(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = noteText.trim();

    if (!text || savingNote) return;

    setSavingNote(true);
    setNoteError("");
    setNoteSuccess("");

    try {
      const response = await fetch(
        `/api/underwriter/applications/${encodeURIComponent(applicationId)}`,
        {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text }),
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success || !result.data?.note) {
        throw new Error(result.error || "Unable to save the note.");
      }

      const savedNote = result.data.note as UnderwriterNote;

      setData((current) =>
        current
          ? {
              ...current,
              notes: [savedNote, ...current.notes],
              underwritingCase: {
                ...current.underwritingCase,
                id:
                  result.data.underwritingCaseId ||
                  current.underwritingCase.id,
              },
            }
          : current
      );

      setNoteText("");
      setNoteSuccess("Note saved to the underwriting file.");
    } catch (err) {
      setNoteError(
        err instanceof Error ? err.message : "Unable to save the note."
      );
    } finally {
      setSavingNote(false);
    }
  }

  if (loading) {
    return (
      <div className="rounded-xl border border-slate-700 bg-slate-800/50 p-10 text-center text-slate-300">
        Loading application and opening underwriting file...
      </div>
    );
  }

  if (error || !data) {
    return (
      <section className="space-y-4">
        <Link
          href="/underwriter-portal/uw-queue"
          className="text-sm font-semibold text-blue-400 hover:text-blue-300"
        >
          ← Back to Underwriting Queue
        </Link>
        <div
          role="alert"
          className="rounded-xl border border-red-500/40 bg-red-950/30 p-5 text-red-200"
        >
          {error || "Application data is unavailable."}
        </div>
        <button
          type="button"
          onClick={() => void loadApplication()}
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-500"
        >
          Retry
        </button>
      </section>
    );
  }

  const application = record(data.application);
  const borrower = record(application.borrower);
  const underwritingCase = record(data.underwritingCase);
  const profile = record(data.form1003.profile);

  const borrowerName =
    [profile.firstName, profile.middleInitial, profile.lastName, profile.suffix]
      .filter(Boolean)
      .join(" ") ||
    String(borrower.fullName || [borrower.firstName, borrower.lastName].filter(Boolean).join(" ")) ||
    "Borrower";

  const propertyAddress = [
    application.propertyAddress,
    application.propertyCity,
    application.propertyState,
    application.propertyZip,
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/underwriter-portal/uw-queue"
          className="text-sm font-semibold text-blue-400 hover:text-blue-300"
        >
          ← Back to Underwriting Queue
        </Link>
        <button
          type="button"
          onClick={() => void loadApplication()}
          className="rounded-lg border border-slate-600 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700"
        >
          Refresh Application
        </button>
      </div>

      <header className="rounded-xl border border-slate-700 bg-slate-800/70 p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-400">
              Underwriting Application
            </p>
            <h1 className="mt-2 text-2xl font-bold text-white sm:text-3xl">
              {borrowerName}
            </h1>
            <p className="mt-2 break-all font-mono text-xs text-slate-400">
              Application ID: {String(application.id || applicationId)}
            </p>
            <p className="mt-1 text-sm text-slate-400">
              Submitted {formatDate(application.createdAt)}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <span className="rounded-full bg-blue-500/15 px-3 py-1.5 text-xs font-semibold text-blue-300">
              Case: {String(underwritingCase.status || "PENDING")}
            </span>
            <span className="rounded-full bg-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-200">
              {String(application.status || "SUBMITTED")}
            </span>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 border-t border-slate-700 pt-5 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="text-xs text-slate-500">Underwriting ID</p>
            <p className="mt-1 break-all font-mono text-sm font-semibold text-emerald-300">
              {String(underwritingCase.id || "Not assigned")}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Requested Loan</p>
            <p className="mt-1 text-lg font-semibold text-white">
              {formatCurrency(application.loanAmount)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Loan Purpose</p>
            <p className="mt-1 text-sm font-semibold text-white">
              {formatValue(application.loanPurpose)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Property Type</p>
            <p className="mt-1 text-sm font-semibold text-white">
              {formatValue(application.propertyType)}
            </p>
          </div>
        </div>
      </header>

      <section className="rounded-xl border border-slate-700 bg-slate-800/60 p-5">
        <h2 className="text-lg font-semibold text-white">Borrower & Property</h2>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <p className="text-xs text-slate-500">Email</p>
            <p className="mt-1 break-words text-sm text-slate-200">
              {String(profile.email || borrower.email || "—")}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Phone</p>
            <p className="mt-1 text-sm text-slate-200">
              {String(profile.phone || borrower.phone || "—")}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Property Address</p>
            <p className="mt-1 break-words text-sm text-slate-200">
              {propertyAddress || "—"}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Occupancy</p>
            <p className="mt-1 text-sm text-slate-200">
              {formatValue(application.occupancy)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Units</p>
            <p className="mt-1 text-sm text-slate-200">
              {formatValue(application.units)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Application Milestone</p>
            <p className="mt-1 text-sm text-slate-200">
              {formatValue(application.milestone)}
            </p>
          </div>
        </div>
      </section>

      <div className="space-y-4">
        <div>
          <h2 className="text-xl font-bold text-white">1003 Application Details</h2>
          <p className="mt-1 text-sm text-slate-400">
            Borrower information and supporting financial details captured at submission.
          </p>
        </div>

        <DataSection title="Borrower Profile" data={data.form1003.profile} />

        <section className="rounded-xl border border-slate-700 bg-slate-800/60 p-5">
          <h2 className="mb-4 text-lg font-semibold text-white">Employment</h2>
          {data.form1003.employment.length === 0 ? (
            <p className="text-sm text-slate-500">No employment information provided.</p>
          ) : (
            <div className="space-y-4">
              {data.form1003.employment.map((item, index) => (
                <div
                  key={`${String(item.employerName || "employment")}-${index}`}
                  className="rounded-lg border border-slate-700 bg-slate-900/50 p-4"
                >
                  <p className="mb-3 font-semibold text-white">
                    {String(item.employerName || `Employment ${index + 1}`)}
                  </p>
                  <DataSection title="Employment Details" data={item} />
                </div>
              ))}
            </div>
          )}
        </section>

        <DataSection title="Income" data={data.form1003.income} />
        <DataSection title="Assets" data={data.form1003.assets} />
        <DataSection title="Liabilities & Monthly Debts" data={data.form1003.liabilities} />
        <DataSection title="Subject Property Details" data={data.form1003.property} />
        <DataSection title="Borrower Declarations" data={data.form1003.declarations} />
      </div>

      <section className="rounded-xl border border-slate-700 bg-slate-800/60 p-5">
        <h2 className="text-lg font-semibold text-white">Underwriting Case</h2>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <p className="text-xs text-slate-500">Case Status</p>
            <p className="mt-1 text-sm font-semibold text-white">
              {formatValue(underwritingCase.status)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Decision</p>
            <p className="mt-1 text-sm font-semibold text-white">
              {formatValue(underwritingCase.decision)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">AUS Finding</p>
            <p className="mt-1 text-sm font-semibold text-white">
              {formatValue(underwritingCase.ausFinding)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Case Created</p>
            <p className="mt-1 text-sm text-slate-200">
              {formatDate(underwritingCase.createdAt)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Last Updated</p>
            <p className="mt-1 text-sm text-slate-200">
              {formatDate(underwritingCase.updatedAt)}
            </p>
          </div>
        </div>
        <div className="mt-4 border-t border-slate-700 pt-4">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Conditions
          </p>
          <p className="mt-2 whitespace-pre-wrap text-sm text-slate-200">
            {formatValue(underwritingCase.conditions)}
          </p>
        </div>
      </section>

      <section className="rounded-xl border border-slate-700 bg-slate-800/60 p-5">
        <h2 className="text-lg font-semibold text-white">Underwriter Notes</h2>
        <form onSubmit={saveNote} className="mt-4 space-y-3">
          <label htmlFor="underwriter-note" className="block text-sm font-medium text-slate-300">
            Add a note to this application
          </label>
          <textarea
            id="underwriter-note"
            value={noteText}
            onChange={(event) => setNoteText(event.target.value)}
            maxLength={10000}
            rows={4}
            placeholder="Enter review findings, follow-up items, or underwriting observations..."
            className="w-full rounded-lg border border-slate-600 bg-slate-900 px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-500">
              {noteText.length.toLocaleString()} / 10,000 characters
            </p>
            <button
              type="submit"
              disabled={!noteText.trim() || savingNote}
              className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {savingNote ? "Saving Note..." : "Save Underwriting Note"}
            </button>
          </div>
          {noteError && (
            <p role="alert" className="text-sm text-red-300">{noteError}</p>
          )}
          {noteSuccess && (
            <p role="status" className="text-sm text-emerald-300">{noteSuccess}</p>
          )}
        </form>

        <div className="mt-6 space-y-3 border-t border-slate-700 pt-5">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-400">
            Note History ({data.notes.length})
          </h3>
          {data.notes.length === 0 ? (
            <p className="text-sm text-slate-500">No notes have been added yet.</p>
          ) : (
            data.notes.map((note) => (
              <article
                key={note.id}
                className="rounded-lg border border-slate-700 bg-slate-900/50 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-white">
                    {note.author} <span className="font-normal text-slate-500">· {note.role}</span>
                  </p>
                  <time className="text-xs text-slate-500">
                    {formatDate(note.createdAt)}
                  </time>
                </div>
                <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-300">
                  {note.text}
                </p>
              </article>
            ))
          )}
        </div>
      </section>
    </section>
  );
}
