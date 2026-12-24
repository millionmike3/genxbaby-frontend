"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";

type DocItem = {
  id: string;
  type: string;
  label: string;
  source: string;
  status?: string;
  uploadedAt: string;
};

export default function AdminClosingPackageBuilderPage() {
  const params = useParams();
  const applicationId = String(params.applicationId ?? "");

  const [docs, setDocs] = useState<DocItem[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const response = await fetch(
          `/api/closing-package/${encodeURIComponent(applicationId)}/documents`,
          { cache: "no-store" }
        );
        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.error || "Unable to load uploaded documents.");
        }

        if (active) {
          setDocs(data.documents);
          setSelected(data.documents.map((doc: DocItem) => doc.id));
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : "Unable to load documents.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    if (applicationId) load();
    return () => { active = false; };
  }, [applicationId]);

  function toggle(id: string) {
    setSelected((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id]
    );
  }

  async function downloadPackage() {
    setError("");

    if (!selected.length) {
      setError("Select at least one document.");
      return;
    }

    setGenerating(true);
    try {
      const response = await fetch(
        `/api/closing-package/${encodeURIComponent(applicationId)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ documentIds: selected }),
        }
      );

      if (!response.ok) {
        const data = await response.json().catch(() => null);
        throw new Error(data?.error || "Closing package generation failed.");
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `closing-package-${applicationId}.zip`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Package generation failed.");
    } finally {
      setGenerating(false);
    }
  }

  if (loading) {
    return <main className="min-h-screen bg-slate-950 text-white p-10">Loading uploaded documents...</main>;
  }

  return (
    <main className="min-h-screen bg-slate-950 text-white p-10">
      <div className="max-w-5xl mx-auto space-y-6">
        <h1 className="text-3xl font-bold">Closing Package Builder</h1>
        <p className="text-slate-400">
          Select uploaded documents to include in the ZIP package.
          The ZIP includes a manifest listing included and excluded files.
        </p>

        {error && (
          <p role="alert" className="rounded border border-red-800 bg-red-950 p-3 text-red-300">
            {error}
          </p>
        )}

        {docs.length === 0 ? (
          <p className="rounded border border-slate-800 p-5 text-slate-300">
            No uploaded document records were found for this application.
          </p>
        ) : (
          <div className="space-y-3 rounded border border-slate-800 p-6">
            <div className="flex justify-between text-sm text-slate-400">
              <span>{docs.length} uploaded document record(s)</span>
              <button
                type="button"
                className="underline"
                onClick={() => setSelected(docs.map((doc) => doc.id))}
              >
                Select all
              </button>
            </div>

            {docs.map((doc) => (
              <label
                key={`${doc.source}-${doc.id}`}
                className="flex items-center justify-between gap-4 border-b border-slate-800 py-3"
              >
                <span>
                  <span className="block font-semibold">{doc.label || doc.type}</span>
                  <span className="block text-xs text-slate-400">
                    {doc.source}
                    {doc.status ? ` · ${doc.status}` : ""}
                    {" · "}
                    {new Date(doc.uploadedAt).toLocaleString()}
                  </span>
                </span>
                <input
                  type="checkbox"
                  checked={selected.includes(doc.id)}
                  onChange={() => toggle(doc.id)}
                  aria-label={`Include ${doc.label || doc.type}`}
                />
              </label>
            ))}
          </div>
        )}

        <button
          type="button"
          disabled={generating || selected.length === 0}
          onClick={downloadPackage}
          className="rounded bg-emerald-600 px-5 py-3 font-semibold text-white disabled:opacity-50"
        >
          {generating ? "Generating ZIP..." : `Generate Closing ZIP (${selected.length})`}
        </button>
      </div>
    </main>
  );
}
