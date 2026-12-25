import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getPrisma } from "@/lib/prisma";

export async function GET() {
  try {
    const session = await auth();

    if (!session) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    if (!["ADMIN", "OWNER"].includes(session.role)) {
      return NextResponse.json(
        { success: false, error: "Forbidden" },
        { status: 403 }
      );
    }

    const prisma = getPrisma();

    const apps = await prisma.application.findMany({
      orderBy: { updatedAt: "desc" },
      include: {
        borrower: true,
        loanOfficer: true,
        underwriting: true,
        pipelineOutput: true,
      },
    });

    const rows = apps.map((application) => {
      const output = application.pipelineOutput;
      const borrower = application.borrower;

      const borrowerName =
        borrower?.firstName && borrower?.lastName
          ? `${borrower.firstName} ${borrower.lastName}`
          : borrower?.fullName ?? "Unknown";

      return {
        id: application.id,
        borrowerName,
        loanOfficerName: application.loanOfficer?.name ?? null,
        loanAmount: application.loanAmount,
        milestone: application.milestone,
        status: application.status,
        uwStatus: application.underwriting?.status ?? null,
        docsRequired: output?.docsRequired ?? 0,
        docsSatisfied: output?.docsSatisfied ?? 0,
        docsPercent: output?.docsPercent ?? 0,
        updatedAt: application.updatedAt,
      };
    });

    return NextResponse.json({
      success: true,
      count: rows.length,
      data: rows,
    });
  } catch (error) {
    console.error("Admin pipeline error:", error);

    return NextResponse.json(
      { success: false, error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
