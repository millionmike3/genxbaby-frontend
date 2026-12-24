"use client";

import { useState } from "react";

type ReviewDocument = {
  id: string;
  applicationId: string;
  borrowerName: string;
  type: string;
  status: string;
  notes: string | null;
  uploadedAt: string;
  applicationStatus: string;
  milestone: string;
  fileUrl: string | null;
};

export default function AdminDocumentReview({
  documents: initialDocuments,
}: {
  documents: ReviewDocument[];
}) {
  const [documents, setDocuments] = useState(initialDocuments);
  const [updating, setUpdating] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);

  async function updateDocument(
    document: ReviewDocument,
    method: "POST" | "PATCH",
    status?: "accepted" | "rejected" | "needs_clarification"
  ) {
    setUpdating(document.id);
    setError(null);
    setSaved(null);

    try {
      const response = await fetch(
        `/api/documents/${encodeURIComponent(document.id)}/update-status`,
        {
          method,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...(method === "POST" ? { status } : {}),
            notes: document.notes ?? "",
          }),
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.error ?? "Document review update failed.");
      }

      setDocuments((previous) =>
        previous.map((item) =>
          item.id === document.id
            ? { ...item, ...result.document }
            : item
        )
      );

      setSaved(document.id);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Document review update failed."
      );
    } finally {
      setUpdating(null);
    }
  }

  function statusClass(status: string) {
    switch (status.toLowerCase()) {
      case "accepted":
        return "text-emerald-400";
      case "rejected":
        return "text-red-400";
      case "needs_clarification":
        return "text-amber-400";
      default:
        return "text-slate-300";
    }
  }

  return (
    <section className="space-y-4">
      {error && (
        <p role="alert" className="rounded border border-red-800 bg-red-950/40 p-3 text-sm text-red-300">
          {error}
        </p>
      )}

      {documents.length === 0 && (
        <div className="rounded-lg border border-slate-800 bg-slate-900 p-6 text-slate-400">
          No borrower documents are currently available for review.
        </div>
      )}

      {documents.map((document) => (
        <article
          key={document.id}
          className="rounded-lg border border-slate-800 bg-slate-900 p-5 space-y-4"
        >
          <div className="flex flex-wrap justify-between gap-4">
            <div>
              <h2 className="font-semibold text-white">
                {document.type.replace(/_/g, " ")}
              </h2>
              <p className="text-sm text-slate-300 mt-1">
                {document.borrowerName}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Application: {document.applicationId}
              </p>
              <p className="text-xs text-slate-500">
                Application status: {document.applicationStatus}
                {" · "}
                {document.milestone}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Uploaded: {new Date(document.uploadedAt).toLocaleString()}
              </p>
            </div>

            <div className="text-sm">
              <span className="text-slate-400">Review status: </span>
              <strong className={statusClass(document.status)}>
                {document.status.replace(/_/g, " ")}
              </strong>
            </div>
          </div>

          {document.fileUrl ? (
            <a
              href={document.fileUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block text-sm text-emerald-400 underline"
            >
              View Secure Document
            </a>
          ) : (
            <p className="text-sm text-amber-400">
              Secure document link unavailable. Check private storage configuration.
            </p>
          )}

          <div className="space-y-2">
            <label
              htmlFor={`notes-${document.id}`}
              className="block text-sm text-slate-300"
            >
              Internal Review Notes
            </label>
            <textarea
              id={`notes-${document.id}`}
              value={document.notes ?? ""}
              maxLength={2000}
              rows={3}
              disabled={updating !== null}
              onChange={(event) => {
                const notes = event.target.value;
                setSaved(null);
                setDocuments((previous) =>
                  previous.map((item) =>
                    item.id === document.id ? { ...item, notes } : item
                  )
                );
              }}
              className="w-full rounded border border-slate-700 bg-slate-950 p-3 text-sm text-white"
              placeholder="Enter internal document review notes..."
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={updating !== null}
              onClick={() => updateDocument(document, "PATCH")}
              className="rounded border border-slate-600 px-4 py-2 text-sm hover:bg-slate-800 disabled:opacity-50"
            >
              Save Notes
            </button>
            <button
              type="button"
              disabled={updating !== null}
              onClick={() => updateDocument(document, "POST", "accepted")}
              className="rounded bg-emerald-700 px-4 py-2 text-sm hover:bg-emerald-600 disabled:opacity-50"
            >
              Accept
            </button>
            <button
              type="button"
              disabled={updating !== null}
              onClick={() => updateDocument(document, "POST", "rejected")}
              className="rounded bg-red-700 px-4 py-2 text-sm hover:bg-red-600 disabled:opacity-50"
            >
              Reject
            </button>
            <button
              type="button"
              disabled={updating !== null}
              onClick={() =>
                updateDocument(document, "POST", "needs_clarification")
              }
              className="rounded bg-amber-700 px-4 py-2 text-sm hover:bg-amber-600 disabled:opacity-50"
            >
              Request Clarification
            </button>

            {updating === document.id && (
              <span className="self-center text-sm text-slate-400">
                Saving...
              </span>
            )}
            {saved === document.id && updating === null && (
              <span role="status" className="self-center text-sm text-emerald-400">
                Saved successfully.
              </span>
            )}
          </div>
        </article>
      ))}
    </section>
  );
}
