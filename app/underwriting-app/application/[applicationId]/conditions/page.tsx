"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";

type ConditionItem = {
  id: string;
  label: string;
  reason: string;
  satisfied: boolean;
  type: string;
  fileUrl?: string;
};

export default function UWConditionsClearingPage() {
  const { applicationId } = useParams();
  const [conditions, setConditions] = useState<ConditionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState("");

  async function load() {
    try {
      const res = await fetch(`/api/application/${applicationId}/checklist`, {
        cache: "no-store",
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || "Unable to load conditions.");
      }

      setConditions(
        data.documents.filter((d: ConditionItem) => d.type === "CONDITION")
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load conditions."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();

    const evtSource = new EventSource(
      `/api/underwriting/${applicationId}/events`
    );

    evtSource.onmessage = () => {
      void load();
    };

    return () => evtSource.close();
  }, [applicationId]);

  async function updateCondition(
    id: string,
    action: "SATISFY" | "REOPEN"
  ) {
    setUpdating(true);
    setError("");

    try {
      const res = await fetch("/api/underwriter/conditions/update", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ applicationId, conditionId: id, action }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || "Unable to update condition.");
      }

      await load();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to update condition."
      );
    } finally {
      setUpdating(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center">
        Loading UW conditions...
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-slate-950 text-white p-10">
      <div className="max-w-4xl mx-auto space-y-10">
        <h1 className="text-3xl font-bold">Underwriter Conditions</h1>
        <p className="text-slate-400">
          Review conditions and record satisfaction or reopening.
        </p>

        {error && (
          <div
            role="alert"
            className="rounded border border-red-700 bg-red-950/40 p-3 text-sm text-red-300"
          >
            {error}
          </div>
        )}

        {conditions.length === 0 ? (
          <p className="text-slate-400 text-sm">
            No conditions for this application.
          </p>
        ) : (
          <div className="space-y-4">
            {conditions.map((c) => (
              <div
                key={c.id}
                className="border border-slate-800 rounded p-4 flex flex-col gap-3"
              >
                <div className="flex justify-between gap-4">
                  <div>
                    <p className="font-semibold">{c.label}</p>
                    <p className="text-xs text-slate-400">{c.reason}</p>
                    {c.fileUrl && (
                      <a
                        href={c.fileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-400 underline text-sm mt-1 inline-block"
                      >
                        View Borrower Upload
                      </a>
                    )}
                  </div>

                  <div className="text-right">
                    {c.satisfied ? (
                      <span className="text-green-400 text-sm font-semibold">
                        Satisfied
                      </span>
                    ) : (
                      <span className="text-red-400 text-sm font-semibold">
                        Required
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex gap-3">
                  {!c.satisfied && (
                    <button
                      disabled={updating}
                      onClick={() => updateCondition(c.id, "SATISFY")}
                      className="px-3 py-2 bg-green-600 rounded text-sm font-semibold disabled:opacity-50"
                    >
                      Mark Satisfied
                    </button>
                  )}

                  {c.satisfied && (
                    <button
                      disabled={updating}
                      onClick={() => updateCondition(c.id, "REOPEN")}
                      className="px-3 py-2 bg-slate-700 rounded text-sm font-semibold disabled:opacity-50"
                    >
                      Reopen
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}