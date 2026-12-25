import { NextResponse } from "next/server";
import {
  requireApplicationDocumentAccess,
  applicationAccessErrorResponse,
} from "@/lib/dal/application-document-access";
import { sendDocuSignEnvelope } from "@/lib/docusign";

type RouteContext = {
  params: Promise<{ applicationId: string }>;
};

export async function POST(
  request: Request,
  { params }: RouteContext
) {
  try {
    const { applicationId } = await params;

    if (!applicationId) {
      return NextResponse.json(
        { success: false, error: "Missing application ID" },
        { status: 400 }
      );
    }

    const { prisma, session } =
      await requireApplicationDocumentAccess(applicationId);

    if (session.role === "BORROWER") {
      return NextResponse.json(
        { success: false, error: "Forbidden" },
        { status: 403 }
      );
    }

    const body = await request.json().catch(() => null);
    const recipientEmail = body?.recipientEmail;
    const recipientName = body?.recipientName;

    if (
      typeof recipientEmail !== "string" ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipientEmail) ||
      typeof recipientName !== "string" ||
      !recipientName.trim()
    ) {
      return NextResponse.json(
        { success: false, error: "Valid recipient name and email are required" },
        { status: 400 }
      );
    }

    const docs = await prisma.documentRequirement.findMany({
      where: {
        applicationId,
        includeInClosing: true,
      },
    });

    const payloadDocs = docs
      .filter(
        (document): document is typeof document & { fileUrl: string } =>
          Boolean(document.fileUrl)
      )
      .map((document) => ({
        name: document.label,
        url: document.fileUrl,
      }));

    if (payloadDocs.length === 0) {
      return NextResponse.json(
        { success: false, error: "No closing documents are available" },
        { status: 409 }
      );
    }

    await sendDocuSignEnvelope(
      applicationId,
      recipientEmail,
      recipientName.trim(),
      payloadDocs
    );

    return NextResponse.json({ success: true });
  } catch (error) {
    const result = applicationAccessErrorResponse(error);

    return NextResponse.json(
      { success: false, error: result.error },
      { status: result.status }
    );
  }
}
