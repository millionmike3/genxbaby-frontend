import { getPrisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

function asRecord(value: unknown): Record<string, unknown> {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return {};
}

function display(value: unknown): string {
  if (value === null || value === undefined) return "—";
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  return JSON.stringify(value);
}

export default async function AdminFraudPage() {
  const prisma = await getPrisma();

  const [events, reviews] = await Promise.all([
    prisma.fraudEvent.findMany({
      orderBy: { createdAt: "desc" },
      take: 200,
    }),
    prisma.fraudReview.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        investor: true,
        case: true,
      },
    }),
  ]);

  return (
    <main className="min-h-screen bg-slate-950 text-white p-6 space-y-10">
      <header>
        <h1 className="text-2xl font-bold">Fraud Intelligence Dashboard</h1>
        <p className="text-sm text-slate-400 mt-2">
          Fraud events associated with applications and investor fraud-review cases.
        </p>
      </header>

      <section>
        <h2 className="text-xl font-semibold mb-4">
          Application Fraud Events ({events.length})
        </h2>

        {events.length === 0 ? (
          <p className="text-sm text-slate-400">No fraud events found.</p>
        ) : (
          <div className="space-y-4">
            {events.map((event) => {
              const payload = asRecord(event.payload);
              const scores = asRecord(payload.scores);
              const signal = asRecord(event.signal);

              return (
                <article key={event.id} className="border border-slate-800 rounded-lg p-4">
                  <div className="flex flex-wrap justify-between gap-4">
                    <div>
                      <p className="font-semibold">
                        {event.eventType ?? "Fraud Event"}
                      </p>
                      <p className="text-xs text-slate-400">
                        User: {event.userId ?? "Unknown"} · Application: {event.applicationId ?? "Not linked"}
                      </p>
                      <p className="text-xs text-slate-500 mt-1">
                        {new Date(event.createdAt).toLocaleString()}
                      </p>
                    </div>

                    <div className="text-sm text-right">
                      <p>Fraud: {display(scores.fraud ?? signal.fraudScore)}</p>
                      <p>Risk: {display(scores.risk ?? signal.riskScore)}</p>
                      <p>Impulsiveness: {display(scores.impulsiveness)}</p>
                    </div>
                  </div>

                  <p className="text-xs text-slate-400 mt-3 break-all">
                    Anchor transaction: {event.anchorTxHash ?? "Not anchored"}
                  </p>

                  <details className="mt-3">
                    <summary className="cursor-pointer text-xs text-slate-400">
                      View event payload and metadata
                    </summary>
                    <pre className="mt-2 text-xs bg-slate-900 p-3 rounded overflow-x-auto whitespace-pre-wrap">
                      {JSON.stringify(
                        {
                          signal: event.signal,
                          payload: event.payload,
                          metadata: event.metadata,
                        },
                        null,
                        2
                      )}
                    </pre>
                  </details>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section>
        <h2 className="text-xl font-semibold mb-4">
          Investor Fraud Review Cases ({reviews.length})
        </h2>

        {reviews.length === 0 ? (
          <p className="text-sm text-slate-400">No investor fraud reviews found.</p>
        ) : (
          <div className="space-y-4">
            {reviews.map((review) => (
              <article
                key={review.id}
                className="bg-slate-900 p-5 rounded-xl border border-slate-800"
              >
                <h3 className="font-semibold">
                  {review.investor?.name ?? "Investor"}
                </h3>
                <p className="text-sm text-slate-300">
                  Case: {review.case?.id ?? review.caseId}
                </p>
                <p className="text-sm text-slate-300">
                  Risk Score: {review.riskScore}
                </p>
                <p className="text-sm text-slate-400">
                  Status: {review.status}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Created: {new Date(review.createdAt).toLocaleString()}
                </p>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
