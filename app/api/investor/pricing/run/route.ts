import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getPrisma } from "@/lib/db/prisma";
import { applyInvestorPricing } from "@/lib/services/pricing";

export async function POST(request: Request) {
  try {
    const session = await auth();

    if (!session) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    if (session.role !== "INVESTOR") {
      return NextResponse.json(
        { success: false, error: "Forbidden" },
        { status: 403 }
      );
    }

    const body = await request.json().catch(() => null);
    const applicationId =
      typeof body?.applicationId === "string"
        ? body.applicationId.trim()
        : "";

    if (!applicationId) {
      return NextResponse.json(
        { success: false, error: "A valid applicationId is required" },
        { status: 400 }
      );
    }

    const prisma = await getPrisma();

    const investor = await prisma.investor.findFirst({
      where: { userId: session.userId },
      select: { id: true },
    });

    if (!investor) {
      return NextResponse.json(
        { success: false, error: "Investor profile not found" },
        { status: 403 }
      );
    }

    // Application ownership is represented by PipelineDeal, not
    // by a nonexistent Application.investorId field.
    const deal = await prisma.pipelineDeal.findFirst({
      where: {
        applicationId,
        investorId: investor.id,
      },
      select: { applicationId: true },
    });

    if (!deal?.applicationId) {
      return NextResponse.json(
        { success: false, error: "Application not found or access denied" },
        { status: 404 }
      );
    }

    const result = await applyInvestorPricing(
      deal.applicationId,
      investor.id
    );

    return NextResponse.json({ success: true, ...result });
  } catch (error) {
    console.error("INVESTOR PRICING ERROR:", error);

    if (
      error instanceof Error &&
      error.message === "Application not found or investor access denied"
    ) {
      return NextResponse.json(
        { success: false, error: "Application not found or access denied" },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { success: false, error: "Unable to process investor pricing" },
      { status: 500 }
    );
  }
}