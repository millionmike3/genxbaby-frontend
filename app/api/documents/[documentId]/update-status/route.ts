import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import {
  requireApplicationDocumentAccess,
  applicationAccessErrorResponse,
  ApplicationAccessError,
} from "@/lib/dal/application-document-access";
import { emitUnderwritingEvent } from "@/app/api/underwriting/[applicationId]/events/route";

type RouteContext = {
  params: Promise<{ documentId: string }>;
};

export const dynamic = "force-dynamic";

const ALLOWED_STATUSES = new Set([
  "accepted",
  "rejected",
  "needs_clarification",
]);

async function authorizeDocumentReview(documentId: string) {
  const session = await auth();

  if (!session) {
    throw new ApplicationAccessError("Unauthorized", 401);
  }

  const applicationId = await prismaDocumentApplicationId(documentId);

  const { prisma, session: authorizedSession } =
    await requireApplicationDocumentAccess(applicationId);

  if (authorizedSession.role === "BORROWER") {
    throw new ApplicationAccessError("Forbidden", 403);
  }

  return { prisma, applicationId };
}

export async function POST(
  req: Request,
  { params }: RouteContext
) {
  try {
    const { documentId } = await params;

    // Authenticate before parsing or looking up the document.
    const session = await auth();

    if (!session) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const body = await req.json();
    const { status, notes } = body ?? {};

    if (typeof status !== "string" || !ALLOWED_STATUSES.has(status)) {
      return NextResponse.json(
        { success: false, error: "Invalid document status" },
        { status: 400 }
      );
    }

    if (
      notes !== undefined &&
      notes !== null &&
      (typeof notes !== "string" || notes.length > 2000)
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "Notes must be text no longer than 2000 characters",
        },
        { status: 400 }
      );
    }

    const { prisma, applicationId } =
      await authorizeDocumentReview(documentId);

    const updated = await prisma.borrowerDocument.update({
      where: { id: documentId },
      data: {
        status,
        ...(notes !== undefined ? { notes } : {}),
      },
    });

    emitUnderwritingEvent(applicationId, {
      type: "DOC_STATUS_UPDATED",
      document: {
        id: updated.id,
        type: updated.type,
        status: updated.status,
        notes: updated.notes,
        uploadedAt: updated.uploadedAt,
      },
    });

    return NextResponse.json({
      success: true,
      document: {
        id: updated.id,
        type: updated.type,
        status: updated.status,
        notes: updated.notes,
        uploadedAt: updated.uploadedAt,
      },
    });
  } catch (error) {
    const result = applicationAccessErrorResponse(error);

    return NextResponse.json(
      { success: false, error: result.error },
      { status: result.status }
    );
  }
}

export async function PATCH(
  req: Request,
  { params }: RouteContext
) {
  try {
    const { documentId } = await params;

    const session = await auth();

    if (!session) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const body = await req.json();
    const { notes } = body ?? {};

    if (typeof notes !== "string" || notes.length > 2000) {
      return NextResponse.json(
        {
          success: false,
          error: "Notes must be text no longer than 2000 characters",
        },
        { status: 400 }
      );
    }

    const { prisma, applicationId } =
      await authorizeDocumentReview(documentId);

    const updated = await prisma.borrowerDocument.update({
      where: { id: documentId },
      data: { notes },
    });

    emitUnderwritingEvent(applicationId, {
      type: "DOC_NOTES_UPDATED",
      document: {
        id: updated.id,
        type: updated.type,
        status: updated.status,
        notes: updated.notes,
        uploadedAt: updated.uploadedAt,
      },
    });

    return NextResponse.json({
      success: true,
      document: {
        id: updated.id,
        type: updated.type,
        status: updated.status,
        notes: updated.notes,
        uploadedAt: updated.uploadedAt,
      },
    });
  } catch (error) {
    const result = applicationAccessErrorResponse(error);

    return NextResponse.json(
      { success: false, error: result.error },
      { status: result.status }
    );
  }
}

async function prismaDocumentApplicationId(documentId: string) {
  const { getPrisma } = await import("@/lib/db/prisma");
  const prisma = await getPrisma();

  const document = await prisma.borrowerDocument.findUnique({
    where: { id: documentId },
    select: { applicationId: true },
  });

  if (!document?.applicationId) {
    throw new ApplicationAccessError("Document not found", 404);
  }

  return document.applicationId;
}
