import { NextResponse } from "next/server";
import { generateChecklistForApplication } from "@/lib/checklistEngine";
import {
  requireApplicationDocumentAccess,
  applicationAccessErrorResponse,
} from "@/lib/dal/application-document-access";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ applicationId: string }>;
};

export async function GET(
  _req: Request,
  { params }: RouteContext
) {
  try {
    const { applicationId } = await params;
    const { prisma } = await requireApplicationDocumentAccess(applicationId);

    const documents = await prisma.documentRequirement.findMany({
      where: { applicationId },
      orderBy: { required: "desc" },
    });

    return NextResponse.json({ success: true, documents });
  } catch (error) {
    const result = applicationAccessErrorResponse(error);
    return NextResponse.json(
      { success: false, error: result.error },
      { status: result.status }
    );
  }
}

export async function POST(
  _req: Request,
  { params }: RouteContext
) {
  try {
    const { applicationId } = await params;

    await requireApplicationDocumentAccess(applicationId);

    const created = await generateChecklistForApplication(applicationId);

    if (!created) {
      return NextResponse.json(
        { success: false, error: "Application not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, documents: created });
  } catch (error) {
    const result = applicationAccessErrorResponse(error);
    return NextResponse.json(
      { success: false, error: result.error },
      { status: result.status }
    );
  }
}