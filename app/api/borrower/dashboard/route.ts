import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getPrisma } from "@/lib/db/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await auth();

    if (!session || session.role !== "BORROWER" || !session.borrowerId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const prisma = await getPrisma();

    const borrower = await prisma.borrower.findFirst({
      where: {
        id: session.borrowerId,
        userId: session.userId,
      },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        createdAt: true,
      },
    });

    if (!borrower) {
      return NextResponse.json(
        { error: "Borrower not found" },
        { status: 404 }
      );
    }

    const applications = await prisma.application.findMany({
      where: { borrowerId: borrower.id },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        loanAmount: true,
        loanPurpose: true,
        incomeMonthly: true,
        incomeAnnual: true,
        employer: true,
        pitiMonthly: true,
        propertyCity: true,
        status: true,
        milestone: true,
        stage: true,
        createdAt: true,
        underwriting: {
          select: {
            dti: true,
            decision: true,
            status: true,
            riskScore: true,
            fraudScore: true,
            ausFinding: true,
          },
        },
        ScoringResult: {
          select: {
            id: true,
            fraudScore: true,
            riskScore: true,
            impulsivenessScore: true,
            signals: true,
            createdAt: true,
          },
        },
      },
    });

    const latestApplication = applications[0] ?? null;
    const latestScore = latestApplication?.ScoringResult ?? null;

    return NextResponse.json({
      success: true,
      borrower,
      applications,
      latestApplication,
      latestScore,
    });
  } catch (error) {
    console.error("Borrower dashboard load failed:", error);

    return NextResponse.json(
      { error: "Failed to load borrower dashboard" },
      { status: 500 }
    );
  }
}
