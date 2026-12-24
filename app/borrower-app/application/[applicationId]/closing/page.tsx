"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";

export default function BorrowerClosingPackagePage() {
  const params = useParams();
  const applicationId = String(params.applicationId ?? "");

  const [milestone, setMilestone] = useState("");
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const response = await fetch(
        `/api/application/${encodeURIComponent(applicationId)}`,
        { cache: "no-store" }
      );
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Unable to load application status.");
      }

      setMilestone(data.application?.milestone ?? "");
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load application status.");
    } finally {
      setLoading(false);
    }
  }, [applicationId]);

  useEffect(() => {
    if (!applicationId) return;

    void load();

    const events = new EventSource(
      `/api/underwriting/${encodeURIComponent(applicationId)}/events`
    );
    events.onmessage = () => { void load(); };

    return () => events.close();
  }, [applicationId, load]);

  async function downloadPackage() {
    setError("");
    setDownloading(true);

    try {
      const response = await fetch(
        `/api/closing-package/${encodeURIComponent(applicationId)}`,
        { method: "GET", cache: "no-store" }
      );

      if (!response.ok) {
        const data = await response.json().catch(() => null);
        throw new Error(data?.error || "Closing package is not available.");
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
      setError(err instanceof Error ? err.message : "Download failed.");
    } finally {
      setDownloading(false);
    }
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-slate-950 text-white flex items-center justify-center">
        Loading closing package...
      </main>
    );
  }

  const isCTC = milestone.trim().toLowerCase() === "clear to close";

  return (
    <main className="min-h-screen bg-slate-950 text-white p-10">
      <div className="max-w-3xl mx-auto space-y-8">
        <h1 className="text-3xl font-bold">Closing Package</h1>

        {error && (
          <p role="alert" className="rounded border border-red-800 bg-red-950 p-3 text-red-300">
            {error}
          </p>
        )}

        {!isCTC ? (
          <p className="text-slate-300">
            Your closing package will be available once your loan is Clear to Close.
          </p>
        ) : (
          <>
            <p className="text-emerald-400 text-lg font-semibold">
              Your loan is Clear to Close.
            </p>
            <p className="text-slate-300">
              Download your available closing documents together in one ZIP file.
            </p>
            <button
              type="button"
              disabled={downloading}
              onClick={downloadPackage}
              className="rounded bg-emerald-600 px-5 py-3 font-semibold text-white disabled:opacity-50"
            >
              {downloading ? "Preparing download..." : "Download Closing Package (ZIP)"}
            </button>
          </>
        )}
      </div>
    </main>
  );
}
