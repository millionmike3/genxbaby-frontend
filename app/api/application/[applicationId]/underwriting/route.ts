import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { getPrisma } from "@/lib/db/prisma";
import { getAccessibleApplication } from "@/lib/api/application-access";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ applicationId: string }> }
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const { applicationId } = await params;
    const application = await getAccessibleApplication(applicationId, session);

    if (!application) {
      return NextResponse.json({ success: false, error: "Application not found" }, { status: 404 });
    }

    const prisma = await getPrisma();
    const data = await prisma.underwritingCase.findUnique({
      where: { applicationId },
      include: {
        decisions: true,
        underwritingEvents: {
          orderBy: { createdAt: "desc" },
        },
      },
    });

    return NextResponse.json({ success: true, data: data ? [data] : [] });
  } catch (error) {
    console.error("Application Underwriting Error:", error);
    return NextResponse.json({ success: false, error: "Internal Server Error" }, { status: 500 });
  }
}
