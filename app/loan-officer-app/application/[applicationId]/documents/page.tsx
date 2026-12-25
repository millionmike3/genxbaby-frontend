
"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";

type BorrowerDocument = {
  id: string;
  type: string;
  status: string;
  notes: string | null;
  fileUrl: string | null;
  uploadedAt: string;
};

const REVIEW_ACTIONS = [
  {
    label: "Approve",
    status: "accepted",
    className: "bg-emerald-700 hover:bg-emerald-600",
  },
  {
    label: "Reject",
    status: "rejected",
    className: "bg-red-700 hover:bg-red-600",
  },
  {
    label: "Request clarification",
    status: "needs_clarification",
    className: "bg-blue-700 hover:bg-blue-600",
  },
] as const;

export default function LODocumentReviewPage() {
  const params = useParams<{ applicationId: string }>();
  const applicationId = params.applicationId;

  const [docs, setDocs] = useState<BorrowerDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const res = await fetch(
        `/api/documents/${encodeURIComponent(applicationId)}/list`,
        { cache: "no-store" }
      );

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || "Unable to load uploaded documents.");
      }

      setDocs(Array.isArray(data.data) ? data.data : []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load uploaded documents."
      );
    } finally {
      setLoading(false);
    }
  }, [applicationId]);

  async function updateDoc(documentId: string, status: string) {
    setUpdatingId(documentId);
    setError("");

    try {
      const res = await fetch(
        `/api/documents/${encodeURIComponent(documentId)}/update-status`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status }),
        }
      );

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || "Unable to update document status.");
      }

      await load();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update document status."
      );
    } finally {
      setUpdatingId(null);
    }
  }

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center">
        Loading uploaded documents...
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-slate-950 text-white p-6 md:p-10">
      <div className="max-w-5xl mx-auto space-y-8">
        <div>
          <h1 className="text-3xl font-bold">Document Review</h1>
          <p className="text-slate-400 mt-2">
            Review documents uploaded by the borrower for this application.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="border border-red-800 bg-red-950/40 text-red-300 rounded-lg p-4"
          >
            {error}
          </div>
        )}

        {docs.length === 0 ? (
          <div className="border border-slate-800 bg-slate-900 rounded-lg p-8 text-center">
            <h2 className="font-semibold text-lg">No uploaded documents</h2>
            <p className="text-slate-400 mt-2">
              No borrower documents have been uploaded for this application.
            </p>
            <button
              onClick={() => void load()}
              className="mt-4 px-4 py-2 rounded bg-slate-700 hover:bg-slate-600"
            >
              Refresh
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {docs.map((doc) => (
              <section
                key={doc.id}
                className="border border-slate-800 bg-slate-900 rounded-lg p-5 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="font-semibold text-lg">{doc.type}</h2>
                    <p className="text-slate-500 text-sm mt-1">
                      Uploaded:{" "}
                      {new Date(doc.uploadedAt).toLocaleString()}
                    </p>
                  </div>

                  <span className="rounded-full bg-slate-800 px-3 py-1 text-sm text-slate-200">
                    {doc.status.replaceAll("_", " ")}
                  </span>
                </div>

                {doc.fileUrl ? (
                  <a
                    href={doc.fileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block text-blue-400 underline text-sm"
                  >
                    View document
                  </a>
                ) : (
                  <p className="text-amber-400 text-sm">
                    Secure document link unavailable. Refresh to try again.
                  </p>
                )}

                {doc.notes && (
                  <div className="rounded bg-slate-950 p-3">
                    <p className="text-xs uppercase tracking-wide text-slate-500 mb-1">
                      Review notes
                    </p>
                    <p className="text-sm text-slate-300 whitespace-pre-wrap">
                      {doc.notes}
                    </p>
                  </div>
                )}

                <div className="flex flex-wrap gap-3 border-t border-slate-800 pt-4">
                  {REVIEW_ACTIONS.map((action) => (
                    <button
                      key={action.status}
                      disabled={updatingId !== null}
                      onClick={() =>
                        void updateDoc(doc.id, action.status)
                      }
                      className={`px-4 py-2 rounded text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed ${action.className}`}
                    >
                      {updatingId === doc.id
                        ? "Updating..."
                        : action.label}
                    </button>
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}

        <button
          onClick={() => void load()}
          disabled={loading || updatingId !== null}
          className="px-4 py-2 rounded bg-slate-700 hover:bg-slate-600 disabled:opacity-50"
        >
          Refresh documents
        </button>
      </div>
    </main>
  );
}
