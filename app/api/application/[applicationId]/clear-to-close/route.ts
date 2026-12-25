import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { getPrisma } from "@/lib/db/prisma";
import { getAccessibleApplication } from "@/lib/api/application-access";
import { recomputeAll } from "@/lib/milestoneEngine";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ applicationId: string }> }
) {
  try {
    const session = await getSession();

    if (!session) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    if (!["ADMIN", "OWNER", "UNDERWRITER"].includes(session.role)) {
      return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
    }

    const { applicationId } = await params;
    const application = await getAccessibleApplication(applicationId, session);

    if (!application) {
      return NextResponse.json({ success: false, error: "Application not found" }, { status: 404 });
    }

    const prisma = await getPrisma();

    const underwriting = await prisma.underwritingCase.findUnique({
      where: { applicationId },
      select: { decision: true },
    });

    if (underwriting?.decision !== "APPROVE") {
      return NextResponse.json({
        success: false,
        error: "Cannot mark Clear to Close without an approved underwriting decision",
      }, { status: 400 });
    }

    const requiredDocuments = await prisma.documentRequirement.count({
      where: { applicationId, required: true },
    });

    const outstandingDocuments = await prisma.documentRequirement.count({
      where: { applicationId, required: true, satisfied: false },
    });

    if (requiredDocuments === 0 || outstandingDocuments > 0) {
      return NextResponse.json({
        success: false,
        error: "Cannot mark Clear to Close until all required document requirements are satisfied",
        requiredDocuments,
        outstandingDocuments,
      }, { status: 400 });
    }

    const updated = await prisma.application.update({
      where: { id: applicationId },
      data: {
        status: "CLEAR_TO_CLOSE",
        milestone: "Clear to Close",
      },
    });

    await recomputeAll(applicationId);

    return NextResponse.json({ success: true, application: updated });
  } catch (error) {
    console.error("Clear to Close Error:", error);
    return NextResponse.json({ success: false, error: "Internal Server Error" }, { status: 500 });
  }
}
