import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getPrisma } from "@/lib/db/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await auth();

    if (!session) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    if (session.role !== "LOAN_OFFICER") {
      return NextResponse.json(
        { success: false, error: "Forbidden" },
        { status: 403 }
      );
    }

    const prisma = await getPrisma();

    const loanOfficer = await prisma.loanOfficer.findUnique({
      where: { userId: session.userId },
      select: { id: true },
    });

    if (!loanOfficer) {
      return NextResponse.json(
        { success: false, error: "Loan Officer profile not found" },
        { status: 403 }
      );
    }

    const applications = await prisma.application.findMany({
      where: {
        loanOfficerId: loanOfficer.id,
      },
      select: {
        id: true,
        status: true,
        milestone: true,
        createdAt: true,
        borrower: {
          select: {
            firstName: true,
            lastName: true,
          },
        },
        pipelineOutput: {
          select: {
            docsRequired: true,
            docsSatisfied: true,
            docsPercent: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return NextResponse.json({
      success: true,
      applications,
    });
  } catch (error) {
    console.error("Loan Officer pipeline error:", error);

    return NextResponse.json(
      { success: false, error: "Internal Server Error" },
      { status: 500 }
    );
  }
}