import { Suspense } from "react";
import { notFound } from "next/navigation";
import { auth } from "@/lib/auth";
import { getApplicationPricingForSession } from "@/lib/dal/application-pricing-access";

type PricingValues = Record<string, unknown>;

type TimelineItem = {
  id: string;
  message: string | null;
  createdAt: Date;
};

function formatPercent(value: unknown): string {
  return typeof value === "number" && Number.isFinite(value)
    ? `${value}%`
    : "—";
}

export default async function PricingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await auth();

  if (!session) {
    notFound();
  }

  const result = await getApplicationPricingForSession(id, session);

  if (result.status !== 200) {
    notFound();
  }

  const { application, pricing, timeline } = result.data;

  if (session.role === "LOAN_OFFICER") {
    return (
      <main className="p-6 space-y-6">
        <h1 className="text-2xl font-bold">
          Approved Pricing — Application #{application.id}
        </h1>
        <section className="border rounded-xl p-6 space-y-3">
          <h2 className="text-lg font-semibold">Borrower Rate</h2>
          {pricing ? (
            <>
              <p className="text-3xl font-bold">
                {formatPercent(pricing.finalRate)}
              </p>
              {pricing.createdAt instanceof Date && (
                <p className="text-sm text-gray-500">
                  Updated {pricing.createdAt.toLocaleString()}
                </p>
              )}
            </>
          ) : (
            <p className="text-sm text-gray-500">
              No approved rate is available yet.
            </p>
          )}
        </section>
      </main>
    );
  }
  if (!pricing) {
    return (
      <div className="p-6">
        <h1 className="text-xl font-semibold">No pricing data found</h1>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-10">
      <h1 className="text-2xl font-bold">
        Pricing — Application #{application.id}
      </h1>

      <Suspense fallback={<div>Loading...</div>}>
        <PricingSummary pricing={pricing} />
        <PricingBreakdown pricing={pricing} />
        <PricingRationale pricing={pricing} />
        <PricingTimeline timeline={timeline} />
      </Suspense>
    </div>
  );
}

function PricingSummary({ pricing }: { pricing: PricingValues }) {
  return (
    <section className="border rounded-xl p-6 bg-white shadow-sm">
      <h2 className="text-lg font-semibold mb-4">Summary</h2>
      <div className="space-y-2 text-sm">
        <div>
          <strong>Base Rate:</strong> {formatPercent(pricing.baseRate)}
        </div>
        <div>
          <strong>LLPA:</strong> {formatPercent(pricing.llpa)}
        </div>
        <div>
          <strong>Risk Adjustments:</strong>{" "}
          {formatPercent(pricing.riskAdjustments)}
        </div>
        <div>
          <strong>Fraud Adjustments:</strong>{" "}
          {formatPercent(pricing.fraudAdjustments)}
        </div>
        <div>
          <strong>Final Rate:</strong> {formatPercent(pricing.finalRate)}
        </div>
      </div>
    </section>
  );
}

function PricingBreakdown({ pricing }: { pricing: PricingValues }) {
  const adjustments = [
    pricing.llpa,
    pricing.riskAdjustments,
    pricing.fraudAdjustments,
  ];

  const total = adjustments.every(
    (value) =>
      typeof value === "number" && Number.isFinite(value)
  )
    ? (adjustments as number[]).reduce((sum, value) => sum + value, 0)
    : null;

  return (
    <section className="border rounded-xl p-6 bg-white shadow-sm">
      <h2 className="text-lg font-semibold mb-4">Breakdown</h2>
      <div className="space-y-2 text-sm">
        <div>
          <strong>Base Rate:</strong> {formatPercent(pricing.baseRate)}
        </div>
        <div>
          <strong>LLPA:</strong> {formatPercent(pricing.llpa)}
        </div>
        <div>
          <strong>Risk Adjustments:</strong>{" "}
          {formatPercent(pricing.riskAdjustments)}
        </div>
        <div>
          <strong>Fraud Adjustments:</strong>{" "}
          {formatPercent(pricing.fraudAdjustments)}
        </div>
        <div className="pt-2 border-t">
          <strong>Total Adjustments:</strong>{" "}
          {total === null ? "—" : `${total}%`}
        </div>
      </div>
    </section>
  );
}

function PricingRationale({ pricing }: { pricing: PricingValues }) {
  const rationale = Array.isArray(pricing.rationale)
    ? pricing.rationale.filter(
        (item): item is string => typeof item === "string"
      )
    : [];

  return (
    <section className="border rounded-xl p-6 bg-white shadow-sm">
      <h2 className="text-lg font-semibold mb-4">Rationale</h2>
      {rationale.length === 0 ? (
        <p className="text-sm text-gray-500">No rationale provided.</p>
      ) : (
        <ul className="space-y-2 text-sm">
          {rationale.map((item, index) => (
            <li key={`${index}-${item}`}>• {item}</li>
          ))}
        </ul>
      )}
    </section>
  );
}

function PricingTimeline({ timeline }: { timeline: TimelineItem[] }) {
  return (
    <section className="border rounded-xl p-6 bg-white shadow-sm">
      <h2 className="text-lg font-semibold mb-4">Pricing Timeline</h2>
      {timeline.length === 0 ? (
        <p className="text-sm text-gray-500">No timeline events.</p>
      ) : (
        <ul className="space-y-2 text-sm">
          {timeline.map((event) => (
            <li key={event.id}>
              <strong>{event.message ?? "Pricing event"}:</strong>{" "}
              {new Date(event.createdAt).toLocaleString()}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
