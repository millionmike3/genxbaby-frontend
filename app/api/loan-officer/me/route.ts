import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getPrisma } from "@/lib/db/prisma";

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

    const officer = await prisma.loanOfficer.findUnique({
      where: { userId: session.userId },
      select: {
        id: true,
        name: true,
        email: true,
      },
    });

    if (!officer) {
      return NextResponse.json(
        { success: false, error: "Loan Officer profile not found" },
        { status: 404 }
      );
    }

    const applications = await prisma.application.findMany({
      where: { loanOfficerId: officer.id },
      select: {
        id: true,
        loanAmount: true,
        status: true,
        milestone: true,
        borrower: {
          select: {
            fullName: true,
            email: true,
          },
        },
        underwriting: {
          select: { status: true },
        },
        pipelineOutput: {
          select: {
            docsRequired: true,
            docsSatisfied: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    const loans = applications.map((app) => ({
      id: app.id,
      borrowerName: app.borrower?.fullName ?? "Unknown",
      borrowerEmail: app.borrower?.email ?? "Unknown",
      loanAmount:
        app.loanAmount == null ? null : Number(app.loanAmount),
      status: app.status,
      milestone: app.milestone,
      docsRequired: app.pipelineOutput?.docsRequired ?? 0,
      docsSatisfied: app.pipelineOutput?.docsSatisfied ?? 0,
      uwStatus: app.underwriting?.status ?? null,
    }));

    return NextResponse.json({
      success: true,
      data: {
        id: officer.id,
        fullName: officer.name,
        email: officer.email,
        loans,
      },
    });
  } catch (error) {
    console.error("Loan Officer dashboard error:", error);

    return NextResponse.json(
      { success: false, error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
