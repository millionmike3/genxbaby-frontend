
import { Prisma } from "@prisma/client";
import { getPrisma } from "@/lib/db/prisma";
import { calculateLeadScore } from "@/lib/types/lead-scoring";
import type { Lead } from "@/lib/types/lead";
import type { LeadEvent } from "@/lib/types/lead-event";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function validBorrowerType(
  value: unknown
): Lead["borrowerType"] | undefined {
  return value === "owner" ||
    value === "investor" ||
    value === "nonprofit" ||
    value === "unknown"
    ? value
    : undefined;
}

function validNumber(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value)
    ? value
    : undefined;
}

export async function calculateAndPersistLeadScore(leadId: string) {
  const prisma = await getPrisma();

  const lead = await prisma.lead.findUnique({
    where: { id: leadId },
    include: {
      leadEvents: {
        orderBy: { timestamp: "asc" },
      },
    },
  });

  if (!lead) return null;

  const existingScores = isRecord(lead.scores) ? lead.scores : {};

  // Financial inputs are read only when they actually exist in stored lead data.
  const loanBalance = validNumber(existingScores.loanBalance);
  const equityEstimate = validNumber(existingScores.equityEstimate);
  const borrowerType = validBorrowerType(existingScores.borrowerType);

  const leadInput = {
    id: lead.id,
    name: lead.name,
    email: lead.email ?? "",
    phone: lead.phone ?? undefined,
    loanBalance,
    equityEstimate,
    borrowerType,
    hardshipScore: 0,
    hardshipBand: "low",
    investorPotentialScore: 0,
    investorPotentialBand: "low",
    impulsivityScore: 0,
    impulsivityBand: "low",
    status: "new",
    createdAt: lead.createdAt,
    updatedAt: lead.updatedAt,
  } satisfies Lead;

  const events = lead.leadEvents.map((event) => ({
    eventType: event.eventType,
    responseTimeMs: event.responseTimeMs,
    lateNight: event.lateNight,
  })) as unknown as LeadEvent[];

  const calculated = calculateLeadScore(leadInput, events);

  const hardshipInputsAvailable =
    loanBalance !== undefined &&
    equityEstimate !== undefined &&
    borrowerType !== undefined;

  const investorInputsAvailable =
    equityEstimate !== undefined &&
    borrowerType !== undefined;

  const persistedCalculation = {
    ...calculated,
    hardshipInputsAvailable,
    investorInputsAvailable,
    eventCount: events.length,
  };

  const updatedScores = {
    ...existingScores,
    leadScoring: persistedCalculation,
  } as Prisma.InputJsonValue;

  const result = await prisma.$transaction(async (tx) => {
    const updatedLead = await tx.lead.update({
      where: { id: leadId },
      data: { scores: updatedScores },
    });

    const scoringResult = await tx.leadScoringResult.create({
      data: {
        leadId,
        impulsivenessScore: calculated.impulsivityScore,
        metadata: {
          source: "lead-scoring",
          hardshipInputsAvailable,
          investorInputsAvailable,
          hardshipScore: calculated.hardshipScore,
          hardshipBand: calculated.hardshipBand,
          investorPotentialScore: calculated.investorPotentialScore,
          investorPotentialBand: calculated.investorPotentialBand,
          impulsivityBand: calculated.impulsivityBand,
          eventCount: events.length,
        },
      },
    });

    return { updatedLead, scoringResult };
  });

  return {
    leadId,
    scores: persistedCalculation,
    scoringResultId: result.scoringResult.id,
    calculatedAt: calculated.calculatedAt,
  };
}
