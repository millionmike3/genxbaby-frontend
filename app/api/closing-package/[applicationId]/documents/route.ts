import { NextResponse } from "next/server";
import {
  requireApplicationDocumentAccess,
  applicationAccessErrorResponse,
} from "@/lib/dal/application-document-access";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ applicationId: string }>;
};

export async function GET(
  _request: Request,
  { params }: RouteContext
) {
  try {
    const { applicationId } = await params;
    const { prisma, session } =
      await requireApplicationDocumentAccess(applicationId);

    if (!["ADMIN", "OWNER", "UNDERWRITER"].includes(session.role)) {
      return NextResponse.json(
        { success: false, error: "Not authorized to view closing documents." },
        { status: 403 }
      );
    }

    const [stored, borrower] = await Promise.all([
      prisma.document.findMany({
        where: { applicationId },
        select: { id: true, type: true, createdAt: true },
        orderBy: { createdAt: "asc" },
      }),
      prisma.borrowerDocument.findMany({
        where: { applicationId },
        select: { id: true, type: true, uploadedAt: true, status: true },
        orderBy: { uploadedAt: "asc" },
      }),
    ]);

    const documents = [
      ...stored.map((doc) => ({
        id: doc.id,
        type: doc.type,
        label: doc.type,
        source: "Document",
        uploadedAt: doc.createdAt.toISOString(),
      })),
      ...borrower.map((doc) => ({
        id: doc.id,
        type: doc.type,
        label: doc.type,
        source: "BorrowerDocument",
        status: doc.status,
        uploadedAt: doc.uploadedAt.toISOString(),
      })),
    ].sort((a, b) => a.uploadedAt.localeCompare(b.uploadedAt));

    return NextResponse.json({ success: true, documents });
  } catch (error) {
    const result = applicationAccessErrorResponse(error);
    return NextResponse.json(
      { success: false, error: result.error },
      { status: result.status }
    );
  }
}
