import { NextResponse, type NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { getPrisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(
  _request: NextRequest,
  { params }: RouteContext
) {
  try {
    const session = await auth();

    if (!session || session.role !== "INVESTOR" || !session.userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const prisma = await getPrisma();

    const investor = await prisma.investor.findFirst({
      where: { userId: session.userId },
      select: { id: true, name: true },
    });

    if (!investor || (id !== "me" && id !== investor.id)) {
      return NextResponse.json({ error: "Investor not found" }, { status: 404 });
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
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          amount: true,
          status: true,
          createdAt: true,
          deal: { select: { id: true, name: true } },
        },
      }),
      prisma.commitment.findMany({
        where: { investorId: investor.id },
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          amount: true,
          status: true,
          createdAt: true,
        },
      }),
      prisma.fundingRequest.findMany({
        where: { investorId: investor.id },
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          amount: true,
          type: true,
          status: true,
          createdAt: true,
        },
      }),
    ]);

    const totalInvested = investments.reduce(
      (sum, item) => sum + item.amount,
      0
    );
    const totalCommitted = commitments.reduce(
      (sum, item) => sum + item.amount,
      0
    );

    return NextResponse.json(
      {
        data: {
          reportType: "INVESTOR_PORTFOLIO_SUMMARY",
          generatedAt: new Date().toISOString(),
          investor: { name: investor.name },
          summary: {
            totalInvested,
            totalCommitted,
            investmentCount: investments.length,
            commitmentCount: commitments.length,
            fundingRequestCount: fundingRequests.length,
            pendingFundingRequestCount: fundingRequests.filter(
              (item) => item.status === "PENDING"
            ).length,
          },
          investments,
          commitments,
          fundingRequests,
          documentGenerated: false,
          message:
            "This is a live portfolio report payload. PDF generation and document storage are not yet connected.",
        },
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("Investor report generation error:", error);
    return NextResponse.json(
      { error: "Unable to generate investor report" },
      { status: 500 }
    );
  }
}
