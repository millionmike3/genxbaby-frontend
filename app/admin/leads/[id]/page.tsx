
import Link from "next/link";
import { getPrisma } from "@/lib/db/prisma";
import ContactForm from "./contact-form";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ id: string }>;
}

function asRecord(value: unknown): Record<string, unknown> {
  if (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  ) {
    return value as Record<string, unknown>;
  }

  return {};
}

function displayScore(value: unknown): string {
  return typeof value === "number" && Number.isFinite(value)
    ? value.toFixed(1)
    : "—";
}

function displayBand(value: unknown): string {
  return typeof value === "string" ? value : "—";
}

function displayDate(value: unknown): string {
  if (typeof value !== "string" && !(value instanceof Date)) {
    return "—";
  }

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleString();
}

function BackToLeads() {
  return (
    <Link
      href="/admin/leads"
      className="inline-flex items-center gap-2 rounded-md border border-gray-700 bg-[#111b27] px-4 py-2 text-sm font-medium text-white transition hover:border-emerald-500 hover:bg-[#172535] hover:text-emerald-400"
    >
      <span aria-hidden="true">←</span>
      Back to Leads
    </Link>
  );
}

export default async function LeadDetailPage({
  params,
}: PageProps) {
  const { id } = await params;
  const prisma = await getPrisma();

  const lead = await prisma.lead.findUnique({
    where: { id },
    include: {
      scoringResults: {
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          createdAt: true,
          fraudScore: true,
          riskScore: true,
          impulsivenessScore: true,
          metadata: true,
        },
      },
      contactAttempts: {
        orderBy: { timestamp: "desc" },
      },
      leadEvents: {
        orderBy: { timestamp: "desc" },
        take: 20,
      },
    },
  });

  if (!lead) {
    return (
      <main className="space-y-5 p-6">
        <BackToLeads />

        <div>
          <h1 className="text-2xl font-semibold text-white">
            Lead not found
          </h1>
          <p className="mt-2 text-gray-400">
            No lead exists with this identifier.
          </p>
        </div>
      </main>
    );
  }

  const storedScores = asRecord(lead.scores);
  const calculation = asRecord(storedScores.leadScoring);
  const latest = lead.scoringResults[0] ?? null;

  return (
    <main className="space-y-6 p-6 text-white">
      <BackToLeads />

      <header className="space-y-2">
        <h1 className="text-2xl font-semibold">
          Lead Detail
        </h1>

        <p className="text-gray-300">{lead.name}</p>

        <p className="text-sm text-gray-400">
          {lead.email ?? "No email"} · {lead.phone ?? "No phone"}
        </p>

        <p className="text-sm text-gray-400">
          Status: {lead.status} · Created:{" "}
          {lead.createdAt.toLocaleString()}
        </p>
      </header>

      <section className="rounded-lg border border-gray-700 bg-[#0c131d] p-5">
        <h2 className="mb-4 text-lg font-semibold">
          Lead Scoring
        </h2>

        {!calculation.calculatedAt ? (
          <p className="text-gray-400">
            No lead-specific scoring calculation has been saved yet.
          </p>
        ) : (
          <div className="grid gap-4 md:grid-cols-3">
            <div>
              <p className="text-sm text-gray-400">
                Hardship Score
              </p>
              <p className="text-2xl font-semibold">
                {displayScore(calculation.hardshipScore)}
              </p>
              <p className="text-sm text-gray-300">
                Band: {displayBand(calculation.hardshipBand)}
              </p>
              <p className="text-xs text-gray-400">
                Inputs available:{" "}
                {calculation.hardshipInputsAvailable === true
                  ? "Yes"
                  : "No"}
              </p>
            </div>

            <div>
              <p className="text-sm text-gray-400">
                Investor Potential
              </p>
              <p className="text-2xl font-semibold">
                {displayScore(
                  calculation.investorPotentialScore
                )}
              </p>
              <p className="text-sm text-gray-300">
                Band:{" "}
                {displayBand(
                  calculation.investorPotentialBand
                )}
              </p>
              <p className="text-xs text-gray-400">
                Inputs available:{" "}
                {calculation.investorInputsAvailable === true
                  ? "Yes"
                  : "No"}
              </p>
            </div>

            <div>
              <p className="text-sm text-gray-400">
                Impulsiveness
              </p>
              <p className="text-2xl font-semibold">
                {displayScore(calculation.impulsivityScore)}
              </p>
              <p className="text-sm text-gray-300">
                Band:{" "}
                {displayBand(calculation.impulsivityBand)}
              </p>
              <p className="text-xs text-gray-400">
                Events evaluated:{" "}
                {typeof calculation.eventCount === "number"
                  ? calculation.eventCount
                  : "—"}
              </p>
            </div>
          </div>
        )}

        {calculation.calculatedAt ? (
          <p className="mt-4 text-xs text-gray-400">
            Last calculation:{" "}
            {displayDate(calculation.calculatedAt)}
          </p>
        ) : null}
      </section>

      <section className="rounded-lg border border-gray-700 bg-[#0c131d] p-5">
        <h2 className="mb-4 text-lg font-semibold">
          Persisted Risk and Fraud Scores
        </h2>

        {latest ? (
          <div className="grid gap-4 md:grid-cols-3">
            <div>
              <p className="text-sm text-gray-400">
                Fraud Score
              </p>
              <p className="text-xl font-semibold">
                {displayScore(latest.fraudScore)}
              </p>
            </div>

            <div>
              <p className="text-sm text-gray-400">
                Risk Score
              </p>
              <p className="text-xl font-semibold">
                {displayScore(latest.riskScore)}
              </p>
            </div>

            <div>
              <p className="text-sm text-gray-400">
                Persisted Impulsiveness
              </p>
              <p className="text-xl font-semibold">
                {displayScore(latest.impulsivenessScore)}
              </p>
            </div>
          </div>
        ) : (
          <p className="text-gray-400">
            No persisted lead scoring records are available.
          </p>
        )}
      </section>

      <section className="rounded-lg border border-gray-700 bg-[#0c131d] p-5">
        <h2 className="mb-4 text-lg font-semibold">
          Scoring History
        </h2>

        {lead.scoringResults.length === 0 ? (
          <p className="text-gray-400">
            No scoring history.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-gray-700 text-gray-300">
                  <th className="p-2">Date</th>
                  <th className="p-2">Fraud</th>
                  <th className="p-2">Risk</th>
                  <th className="p-2">Impulsiveness</th>
                </tr>
              </thead>

              <tbody>
                {lead.scoringResults.map((record) => (
                  <tr
                    key={record.id}
                    className="border-b border-gray-800"
                  >
                    <td className="p-2">
                      {record.createdAt.toLocaleString()}
                    </td>
                    <td className="p-2">
                      {displayScore(record.fraudScore)}
                    </td>
                    <td className="p-2">
                      {displayScore(record.riskScore)}
                    </td>
                    <td className="p-2">
                      {displayScore(record.impulsivenessScore)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="rounded-lg border border-gray-700 bg-[#0c131d] p-5">
        <h2 className="mb-4 text-lg font-semibold">
          Record Contact Attempt
        </h2>

        <ContactForm leadId={lead.id} />
      </section>

      <section className="rounded-lg border border-gray-700 bg-[#0c131d] p-5">
        <h2 className="mb-4 text-lg font-semibold">
          Contact History
        </h2>

        {lead.contactAttempts.length === 0 ? (
          <p className="text-gray-400">
            No contact attempts recorded.
          </p>
        ) : (
          <ul className="space-y-3">
            {lead.contactAttempts.map((attempt) => (
              <li
                key={attempt.id}
                className="border-b border-gray-700 pb-3"
              >
                <p className="font-medium">
                  {attempt.channel ?? "Contact"} ·{" "}
                  {attempt.outcome ?? "Outcome not recorded"}
                </p>

                <p className="text-sm text-gray-400">
                  {attempt.timestamp.toLocaleString()}
                </p>

                {attempt.notes ? (
                  <p className="mt-1 text-sm text-gray-300">
                    {attempt.notes}
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-lg border border-gray-700 bg-[#0c131d] p-5">
        <h2 className="mb-4 text-lg font-semibold">
          Recent Lead Events
        </h2>

        {lead.leadEvents.length === 0 ? (
          <p className="text-gray-400">
            No lead events recorded.
          </p>
        ) : (
          <ul className="space-y-3">
            {lead.leadEvents.map((event) => (
              <li
                key={event.id}
                className="border-b border-gray-700 pb-3"
              >
                <p className="font-medium">
                  {event.eventType}
                </p>

                <p className="text-sm text-gray-400">
                  {event.timestamp.toLocaleString()}
                </p>

                {event.description ? (
                  <p className="text-sm text-gray-300">
                    {event.description}
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </section>

      <BackToLeads />
    </main>
  );
}
