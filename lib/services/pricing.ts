import { getPrisma } from "@/lib/db/prisma";

export async function applyInvestorPricing(
  applicationId: string,
  investorId: string
) {
  const prisma = await getPrisma();

  // Verify the investor owns the application through the canonical relation.
  const app = await prisma.application.findFirst({
    where: {
      id: applicationId,
      pipelineDeals: {
        some: { investorId },
      },
    },
    include: {
      underwriting: true,
    },
  });

  if (!app) {
    throw new Error("Application not found or investor access denied");
  }

  if (!app.underwriting) {
    return {
      decision: "refer",
      finalRate: null,
      llpa: null,
      reasons: ["Application has no underwriting case"],
    };
  }

  const investor = await prisma.investor.findUnique({
    where: { id: investorId },
    include: {
      pricingSheet: {
        include: {
          llpaRows: true,
          overlays: true,
          nonqmRules: true,
        },
      },
    },
  });

  if (!investor?.pricingSheet) {
    return {
      decision: "refer",
      finalRate: null,
      llpa: null,
      reasons: ["Investor pricing sheet is not configured"],
    };
  }

  const sheet = investor.pricingSheet;
  const reasons: string[] = [];

  if (sheet.baseRate == null || !Number.isFinite(sheet.baseRate)) {
    return {
      decision: "refer",
      finalRate: null,
      llpa: null,
      reasons: ["Investor pricing sheet has no valid base rate"],
    };
  }

  // The evolved schema stores these configurations, but their criteria and
  // adjustment units are not sufficiently defined to apply safely here.
  const hasConfiguredAdjustments =
    sheet.adjustments != null ||
    sheet.llpaRows.length > 0 ||
    sheet.overlays.length > 0 ||
    sheet.nonqmRules.length > 0;

  if (hasConfiguredAdjustments) {
    return {
      decision: "refer",
      baseRate: sheet.baseRate,
      finalRate: null,
      llpa: null,
      reasons: [
        "Investor pricing configuration contains adjustment rules that require a defined criteria and unit contract before calculation.",
      ],
    };
  }

  // Base-rate-only result. This is not an underwriting approval.
  const finalRate = sheet.baseRate;
  const llpa = 0;

  const result = await prisma.$transaction(async (tx) => {
    const pricingResult = await tx.pricingResult.create({
      data: {
        applicationId: app.id,
        finalRate,
        components: {
          baseRate: sheet.baseRate,
          llpa: 0,
          overlays: [],
          nonQmAdjustments: [],
          calculationMode: "BASE_RATE_ONLY",
        },
        metadata: {
          investorId,
          pricingSheetId: sheet.id,
          calculationMode: "BASE_RATE_ONLY",
        },
      },
    });

    await tx.underwritingCase.update({
      where: { id: app.underwriting!.id },
      data: {
        investorDecision: "refer",
        investorReasons: [
          "Base rate calculated only; investor eligibility and adjustment rules have not been evaluated.",
        ],
        finalRate,
        llpa,
      },
    });

    return pricingResult;
  });

  reasons.push(
    "Base rate retrieved from the investor pricing sheet. No eligibility approval or pricing adjustments were applied."
  );

  return {
    decision: "refer",
    baseRate: sheet.baseRate,
    finalRate,
    llpa,
    pricingResultId: result.id,
    reasons,
  };
}