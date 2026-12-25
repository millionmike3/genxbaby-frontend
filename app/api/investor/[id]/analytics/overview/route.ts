import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getPrisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await auth();

    if (!session || session.role !== "INVESTOR" || !session.userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const prisma = await getPrisma();

    const investor = await prisma.investor.findFirst({
      where: { userId: session.userId },
      select: { id: true },
    });

    if (!investor) {
      return NextResponse.json({ error: "Investor profile not found" }, { status: 404 });
    }

    const onboarding = await prisma.investorOnboarding.findFirst({
      where: { investorId: investor.id },
      orderBy: { createdAt: "desc" },
      select: { status: true },
    });

    if (onboarding?.status !== "APPROVED") {
      return NextResponse.json(
        { error: "Approved investor onboarding is required" },
        { status: 403 }
      );
    }

    const [investments, commitments, fundingRequests] = await Promise.all([
      prisma.investment.findMany({
        where: { investorId: investor.id },
        include: { deal: { select: { id: true, name: true } } },
        orderBy: { createdAt: "desc" },
      }),
      prisma.commitment.findMany({
        where: { investorId: investor.id },
        orderBy: { createdAt: "desc" },
      }),
      prisma.fundingRequest.findMany({
        where: { investorId: investor.id },
        orderBy: { createdAt: "desc" },
      }),
    ]);

    const totalInvested = investments.reduce((sum, item) => sum + item.amount, 0);
    const totalCommitted = commitments.reduce((sum, item) => sum + item.amount, 0);

    const dealAllocations = new Map<
      number,
      { dealId: number; dealName: string; amount: number; investments: number }
    >();

    for (const investment of investments) {
      const existing = dealAllocations.get(investment.dealId);

      if (existing) {
        existing.amount += investment.amount;
        existing.investments += 1;
      } else {
        dealAllocations.set(investment.dealId, {
          dealId: investment.dealId,
          dealName: investment.deal.name,
          amount: investment.amount,
          investments: 1,
        });
      }
    }

    const investmentStatuses = investments.reduce<Record<string, number>>((result, item) => {
      const status = item.status || "UNKNOWN";
      result[status] = (result[status] || 0) + 1;
      return result;
    }, {});

    const commitmentStatuses = commitments.reduce<Record<string, number>>((result, item) => {
      const status = item.status || "UNKNOWN";
      result[status] = (result[status] || 0) + 1;
      return result;
    }, {});

    return NextResponse.json(
      {
        data: {
          totalInvested,
          totalCommitted,
          investmentCount: investments.length,
          dealCount: dealAllocations.size,
          commitmentCount: commitments.length,
          fundingRequestCount: fundingRequests.length,
          pendingFundingRequests: fundingRequests.filter(
            (item) => item.status === "PENDING"
          ).length,
          investmentStatuses,
          commitmentStatuses,
          dealAllocations: Array.from(dealAllocations.values()).sort(
            (a, b) => b.amount - a.amount
          ),
          recentFundingRequests: fundingRequests.slice(0, 10).map((item) => ({
            id: item.id,
            amount: item.amount,
            type: item.type,
            status: item.status,
            createdAt: item.createdAt,
          })),
        },
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("Investor analytics error:", error);
    return NextResponse.json(
      { error: "Unable to load investor analytics" },
      { status: 500 }
    );
  }
}

