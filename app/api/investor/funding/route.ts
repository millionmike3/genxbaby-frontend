import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getPrisma } from "@/lib/db/prisma";

export const dynamic = "force-dynamic";

async function getApprovedInvestor() {
  const session = await auth();

  if (!session || session.role !== "INVESTOR") {
    return { error: "Unauthorized", status: 401 as const };
  }

  const prisma = await getPrisma();

  const investor = await prisma.investor.findFirst({
    where: { userId: session.userId },
    select: { id: true },
  });

  if (!investor) {
    return { error: "Investor profile not found", status: 404 as const };
  }

  const onboarding = await prisma.investorOnboarding.findFirst({
    where: { investorId: investor.id },
    orderBy: { createdAt: "desc" },
    select: { status: true },
  });

  if (onboarding?.status !== "APPROVED") {
    return { error: "Investor onboarding approval required", status: 403 as const };
  }

  return { prisma, investor };
}

export async function GET() {
  try {
    const access = await getApprovedInvestor();

    if ("error" in access) {
      return NextResponse.json(
        { error: access.error },
        { status: access.status }
      );
    }

    const requests = await access.prisma.fundingRequest.findMany({
      where: { investorId: access.investor.id },
      orderBy: { createdAt: "desc" },
      take: 100,
    });

    return NextResponse.json(
      { success: true, requests },
      { headers: { "Cache-Control": "private, no-store" } }
    );
  } catch (error) {
    console.error("Investor funding history error:", error);
    return NextResponse.json(
      { error: "Unable to retrieve funding history" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const access = await getApprovedInvestor();

    if ("error" in access) {
      return NextResponse.json(
        { error: access.error },
        { status: access.status }
      );
    }

    const body = await req.json();
    const amount = Number(body.amount);
    const type = body.type;

    if (!Number.isFinite(amount) || amount <= 0) {
      return NextResponse.json(
        { error: "Enter a valid positive amount" },
        { status: 400 }
      );
    }

    if (type !== "CONTRIBUTION" && type !== "WITHDRAWAL") {
      return NextResponse.json(
        { error: "Invalid funding request type" },
        { status: 400 }
      );
    }

    const request = await access.prisma.fundingRequest.create({
      data: {
        investorId: access.investor.id,
        amount,
        type,
        status: "PENDING",
      },
    });

    return NextResponse.json(
      { success: true, request },
      { status: 201 }
    );
  } catch (error) {
    console.error("Investor funding request error:", error);
    return NextResponse.json(
      { error: "Unable to submit funding request" },
      { status: 500 }
    );
  }
}
