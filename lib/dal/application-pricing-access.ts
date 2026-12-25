import "server-only";

import { getPrisma } from "@/lib/db/prisma";
import type { AppSession } from "@/lib/session";

export async function getApplicationPricingForSession(
  applicationId: string,
  session: AppSession
) {
  const prisma = await getPrisma();

  const application = await prisma.application.findUnique({
    where: { id: applicationId },
    select: {
      id: true,
      borrower: { select: { userId: true } },
      loanOfficer: { select: { userId: true } },
      pipelineDeals: {
        select: {
          investor: { select: { userId: true } },
        },
      },
      pricingResults: {
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          createdAt: true,
          finalRate: true,
          components: true,
          metadata: true,
        },
      },
      timelineEvents: {
        where: { type: "PRICING" },
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          message: true,
          createdAt: true,
        },
      },
    },
  });

  if (!application) {
    return { status: 404 as const };
  }

  const isAuthorized =
    session.role === "ADMIN" ||
    (session.role === "BORROWER" &&
      application.borrower?.userId === session.userId) ||
    (session.role === "LOAN_OFFICER" &&
      application.loanOfficer?.userId === session.userId) ||
    (session.role === "INVESTOR" &&
      application.pipelineDeals.some(
        (deal) => deal.investor?.userId === session.userId
      ));

  if (!isAuthorized) {
    return { status: 403 as const };
  }

  const latest = application.pricingResults[0] ?? null;
  const isLoanOfficer = session.role === "LOAN_OFFICER";

  if (isLoanOfficer) {
    const pricing = latest
      ? {
          finalRate: latest.finalRate,
          createdAt: latest.createdAt,
        }
      : null;

    return {
      status: 200 as const,
      data: {
        application: { id: application.id },
        pricing,
        pricingHistory: application.pricingResults.map((item) => ({
          createdAt: item.createdAt,
          finalRate: item.finalRate,
        })),
        timeline: [],
      },
    };
  }

  const components =
    latest?.components !== null &&
    latest?.components !== undefined &&
    typeof latest.components === "object" &&
    !Array.isArray(latest.components)
      ? (latest.components as Record<string, unknown>)
      : {};

  const pricing = latest
    ? {
        ...components,
        finalRate:
          latest.finalRate ??
          (typeof components.finalRate === "number"
            ? components.finalRate
            : null),
        createdAt: latest.createdAt,
      }
    : null;

  return {
    status: 200 as const,
    data: {
      application: { id: application.id },
      pricing,
      pricingHistory: application.pricingResults,
      timeline: application.timelineEvents,
    },
  };
}
