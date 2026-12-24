"use client";

import { useEffect, useState } from "react";

type BorrowerDocument = {
  id: string;
  type: string;
  fileUrl: string | null;
  status: string;
  notes?: string | null;
  uploadedAt: string;
};

export default function OwnerDocumentReview({
  applicationId,
}: {
  applicationId: string;
}) {
  const [documents, setDocuments] = useState<BorrowerDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [savedDocumentId, setSavedDocumentId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadDocuments() {
      try {
        const response = await fetch(
          `/api/documents/${encodeURIComponent(applicationId)}/list`,
          { cache: "no-store" }
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.error ?? "Unable to load documents.");
        }

        if (!cancelled) {
          setDocuments(Array.isArray(result.data) ? result.data : []);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Unable to load documents.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadDocuments();

    return () => {
      cancelled = true;
    };
  }, [applicationId]);

  async function saveNotes(document: BorrowerDocument) {
    setUpdating(document.id);
    setError(null);
    setSavedDocumentId(null);

    try {
      const response = await fetch(
        `/api/documents/${encodeURIComponent(document.id)}/update-status`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ notes: document.notes ?? "" }),
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.error ?? "Unable to save review notes.");
      }

      setDocuments((previous) =>
        previous.map((item) =>
          item.id === document.id
            ? { ...item, ...result.document, fileUrl: item.fileUrl }
            : item
        )
      );

      setSavedDocumentId(document.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save review notes.");
    } finally {
      setUpdating(null);
    }
  }

  async function updateStatus(
    document: BorrowerDocument,
    status: "accepted" | "rejected" | "needs_clarification"
  ) {
    setUpdating(document.id);
    setError(null);
    setSavedDocumentId(null);

    try {
      const response = await fetch(
        `/api/documents/${encodeURIComponent(document.id)}/update-status`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            status,
            notes: document.notes ?? "",
          }),
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.error ?? "Document update failed.");
      }

      setDocuments((previous) =>
        previous.map((item) =>
          item.id === document.id
            ? { ...item, ...result.document, fileUrl: item.fileUrl }
            : item
        )
      );

      setSavedDocumentId(document.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Document update failed.");
    } finally {
      setUpdating(null);
    }
  }

  return (
    <section className="border border-slate-800 bg-slate-900 rounded-lg p-6 space-y-5">
      <div>
        <h2 className="text-xl font-semibold">Borrower Document Review</h2>
        <p className="text-sm text-slate-400 mt-1">
          Review uploaded documents and record underwriting decisions.
        </p>
      </div>

      {loading && <p className="text-slate-400">Loading secure documents...</p>}

      {error && (
        <p role="alert" className="text-sm text-red-400">{error}</p>
      )}

      {!loading && documents.length === 0 && !error && (
        <p className="text-slate-400">No borrower documents uploaded.</p>
      )}

      {documents.map((document) => (
        <article
          key={document.id}
          className="border border-slate-700 rounded-lg p-4 space-y-4"
        >
          <div className="flex flex-wrap justify-between gap-3">
            <div>
              <h3 className="font-semibold capitalize">
                {document.type.replace(/_/g, " ")}
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Uploaded: {new Date(document.uploadedAt).toLocaleString()}
              </p>
              <p className="text-sm mt-2">
                Status: <span className="text-emerald-400">{document.status}</span>
              </p>
            </div>

            {document.fileUrl ? (
              <a
                href={document.fileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-emerald-400 underline text-sm"
              >
                View Document
              </a>
            ) : (
              <span className="text-sm text-amber-400">
                Secure document link unavailable
              </span>
            )}
          </div>

          <textarea
            aria-label={`Review notes for ${document.type}`}
            value={document.notes ?? ""}
            onChange={(event) => {
              setSavedDocumentId(null);
              setDocuments((previous) =>
                previous.map((item) =>
                  item.id === document.id
                    ? { ...item, notes: event.target.value }
                    : item
                )
              );
            }}
            maxLength={2000}
            rows={3}
            placeholder="Enter document review notes..."
            className="w-full bg-slate-950 border border-slate-700 rounded p-3 text-sm text-white"
          />

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={updating !== null}
              onClick={() => saveNotes(document)}
              className="border border-slate-600 hover:bg-slate-800 disabled:opacity-50 px-4 py-2 rounded text-sm"
            >
              Save Notes
            </button>

            <button
              type="button"
              disabled={updating !== null}
              onClick={() => updateStatus(document, "accepted")}
              className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 px-4 py-2 rounded text-sm"
            >
              Accept
            </button>

            <button
              type="button"
              disabled={updating !== null}
              onClick={() => updateStatus(document, "rejected")}
              className="bg-red-600 hover:bg-red-700 disabled:opacity-50 px-4 py-2 rounded text-sm"
            >
              Reject
            </button>

            <button
              type="button"
              disabled={updating !== null}
              onClick={() => updateStatus(document, "needs_clarification")}
              className="bg-amber-600 hover:bg-amber-700 disabled:opacity-50 px-4 py-2 rounded text-sm"
            >
              Request Clarification
            </button>

            {updating === document.id && (
              <span className="text-sm text-slate-400">Saving...</span>
            )}

            {savedDocumentId === document.id && updating === null && (
              <span role="status" className="text-sm text-emerald-400">
                Saved successfully.
              </span>
            )}
          </div>
        </article>
      ))}
    </section>
  );
}
