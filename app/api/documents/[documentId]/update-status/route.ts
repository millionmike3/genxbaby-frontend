import { NextResponse } from "next/server";
import {
requireApplicationDocumentAccess,
applicationAccessErrorResponse,
ApplicationAccessError,
} from "@/lib/dal/application-document-access";
import { emitUnderwritingEvent } from "@/app/api/underwriting/[applicationId]/events/route";

type RouteContext = {
params: Promise<{ documentId: string }>;
};

const ALLOWED_STATUSES = new Set([
"accepted",
"rejected",
"needs_clarification",
]);

export async function POST(
req: Request,
{ params }: RouteContext
) {
try {
const { documentId } = await params;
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
{ success: false, error: "Notes must be text no longer than 2000 characters" },
{ status: 400 }
);
}

const { prisma, session } = await requireApplicationDocumentAccess(
(await prismaDocumentApplicationId(documentId))
);

if (session.role === "BORROWER") {
throw new ApplicationAccessError("Forbidden", 403);
}

const existing = await prisma.borrowerDocument.findUnique({
where: { id: documentId },
});

if (!existing || !existing.applicationId) {
return NextResponse.json(
{ success: false, error: "Document not found" },
{ status: 404 }
);
}

const updated = await prisma.borrowerDocument.update({
where: { id: documentId },
data: {
status,
...(notes !== undefined ? { notes } : {}),
},
});

emitUnderwritingEvent(existing.applicationId, {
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