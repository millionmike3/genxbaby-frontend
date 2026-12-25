import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getPrisma } from "@/lib/db/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await auth();

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (session.role !== "INVESTOR") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const prisma = await getPrisma();

    const investor = await prisma.investor.findFirst({
      where: { userId: session.userId },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        createdAt: true,
        investorPotentialScore: true,
        investorPotentialBand: true,
      },
    });

    const privateHeaders = {
      "Cache-Control": "private, no-store",
    };

    if (!investor) {
      return NextResponse.json(
        {
          success: true,
          onboardingRequired: true,
          onboardingStatus: null,
          accessRestricted: true,
          investor: null,
          summary: null,
          investments: [],
          commitments: [],
          fundingRequests: [],
          performanceSnapshots: [],
          capitalFlows: [],
        },
        { headers: privateHeaders }
      );
    }

    const investorId = investor.id;

    const onboarding = await prisma.investorOnboarding.findFirst({
      where: { investorId },
      select: { status: true, createdAt: true },
      orderBy: { createdAt: "desc" },
    });

    const onboardingStatus = onboarding?.status ?? null;

    if (onboardingStatus !== "APPROVED") {
      return NextResponse.json(
        {
          success: true,
          onboardingRequired: onboardingStatus === null,
          onboardingStatus,
          accessRestricted: true,
          investor,
          summary: null,
          investments: [],
          commitments: [],
          fundingRequests: [],
          performanceSnapshots: [],
          capitalFlows: [],
        },
        { headers: privateHeaders }
      );
    }

    const [
      investmentTotals,
      commitmentTotals,
      pendingFundingTotals,
      investments,
      commitments,
      fundingRequests,
      performanceSnapshots,
      capitalFlows,
    ] = await Promise.all([
      prisma.investment.aggregate({
        where: { investorId },
        _sum: { amount: true },
        _count: { _all: true },
      }),
      prisma.commitment.aggregate({
        where: { investorId },
        _sum: { amount: true },
        _count: { _all: true },
      }),
      prisma.fundingRequest.aggregate({
        where: { investorId, status: "PENDING" },
        _sum: { amount: true },
      }),
      prisma.investment.findMany({
        where: { investorId },
        select: {
          id: true,
          dealId: true,
          amount: true,
          status: true,
          createdAt: true,
        },
        orderBy: { createdAt: "desc" },
        take: 10,
      }),
      prisma.commitment.findMany({
        where: { investorId },
        select: {
          id: true,
          amount: true,
          status: true,
          createdAt: true,
        },
        orderBy: { createdAt: "desc" },
        take: 10,
      }),
      prisma.fundingRequest.findMany({
        where: { investorId },
        select: {
          id: true,
          amount: true,
          type: true,
          status: true,
          createdAt: true,
        },
        orderBy: { createdAt: "desc" },
        take: 10,
      }),
      prisma.investorPerformanceSnapshot.findMany({
        where: { investorId },
        select: {
          id: true,
          createdAt: true,
          metrics: true,
          metadata: true,
        },
        orderBy: { createdAt: "desc" },
        take: 5,
      }),
      prisma.investorCapitalFlow.findMany({
        where: { investorId },
        select: {
          id: true,
          createdAt: true,
          flowAmount: true,
          flowType: true,
          metadata: true,
        },
        orderBy: { createdAt: "desc" },
        take: 10,
      }),
    ]);

    return NextResponse.json(
      {
        success: true,
        onboardingRequired: false,
        onboardingStatus,
        accessRestricted: false,
        investor,
        summary: {
          investmentCount: investmentTotals._count._all,
          totalInvested: investmentTotals._sum.amount ?? 0,
          commitmentCount: commitmentTotals._count._all,
          totalCommitted: commitmentTotals._sum.amount ?? 0,
          pendingFunding: pendingFundingTotals._sum.amount ?? 0,
        },
        investments,
        commitments,
        fundingRequests,
        performanceSnapshots,
        capitalFlows,
      },
      { headers: privateHeaders }
    );
  } catch (error) {
    console.error("INVESTOR DASHBOARD ERROR:", error);
    return NextResponse.json(
      { error: "Unable to load investor dashboard" },
      { status: 500 }
    );
  }
}
