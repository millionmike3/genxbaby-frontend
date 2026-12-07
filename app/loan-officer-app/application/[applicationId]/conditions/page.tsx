"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";

type ConditionItem = {
  id: string;
  label: string;
  reason: string;
  satisfied: boolean;
  type: string;
  fileUrl?: string;
};

export default function LOConditionsManagementPage() {
  const params = useParams<{ applicationId: string }>();
  const applicationId = params.applicationId;

  const [conditions, setConditions] = useState<ConditionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const res = await fetch(
        `/api/application/${encodeURIComponent(applicationId)}/checklist`,
        { cache: "no-store" }
      );
      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || "Unable to load conditions.");
      }

      setConditions(
        (data.documents || []).filter(
          (item: ConditionItem) => item.type === "CONDITION"
        )
      );
      setError("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load conditions."
      );
    } finally {
      setLoading(false);
    }
  }, [applicationId]);

  useEffect(() => {
    void load();

    const evtSource = new EventSource(
      `/api/underwriting/${encodeURIComponent(applicationId)}/events`
    );

    evtSource.onmessage = () => {
      void load();
    };

    return () => evtSource.close();
  }, [applicationId, load]);

  async function updateCondition(
    id: string,
    action: "SATISFY" | "REOPEN"
  ) {
    setUpdating(true);
    setError("");

    try {
      const res = await fetch("/api/lo/conditions/update", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          applicationId,
          conditionId: id,
          action,
        }),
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
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-white">
        Loading conditions...
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-slate-950 text-white p-10">
      <div className="max-w-4xl mx-auto space-y-10">
        <h1 className="text-3xl font-bold">Conditions Management</h1>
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
            No conditions for this loan.
          </p>
        ) : (
          <div className="space-y-4">
            {conditions.map((condition) => (
              <div
                key={condition.id}
                className="border border-slate-800 rounded p-4 flex flex-col gap-3"
              >
                <div className="flex justify-between gap-4">
                  <div>
                    <p className="font-semibold">{condition.label}</p>
                    <p className="text-xs text-slate-400">
                      {condition.reason}
                    </p>

                    {condition.fileUrl && (
                      <a
                        href={condition.fileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-400 underline text-sm mt-1 inline-block"
                      >
                        View Borrower Upload
                      </a>
                    )}
                  </div>

                  <div className="text-right">
                    {condition.satisfied ? (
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
                  {!condition.satisfied && (
                    <button
                      disabled={updating}
                      onClick={() =>
                        void updateCondition(condition.id, "SATISFY")
                      }
                      className="px-3 py-2 bg-green-600 rounded text-sm font-semibold disabled:opacity-50"
                    >
                      Mark Satisfied
                    </button>
                  )}

                  {condition.satisfied && (
                    <button
                      disabled={updating}
                      onClick={() =>
                        void updateCondition(condition.id, "REOPEN")
                      }
                      className="px-3 py-2 bg-slate-700 rounded text-sm font-semibold disabled:opacity-50"
                    >
                      Reopen Condition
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