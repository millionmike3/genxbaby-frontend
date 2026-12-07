import { NextResponse } from "next/server";
import {
requireApplicationDocumentAccess,
applicationAccessErrorResponse,
} from "@/lib/dal/application-document-access";
import { getPrivateDocumentSignedUrl } from "@/lib/storage/private-documents";

type RouteContext = {
params: Promise<{ documentId: string }>;
};

export const dynamic = "force-dynamic";

export async function GET(
_req: Request,
{ params }: RouteContext
) {
try {
// The existing client URL uses this dynamic segment for applicationId.
const { documentId: applicationId } = await params;

const { prisma } =
await requireApplicationDocumentAccess(applicationId);

const documents = await prisma.borrowerDocument.findMany({
where: { applicationId },
orderBy: { uploadedAt: "desc" },
});

const data = await Promise.all(
documents.map(async (document) => ({
...document,
fileUrl: await getPrivateDocumentSignedUrl(document.fileUrl),
}))
);

return NextResponse.json({ success: true, data });
} catch (error) {
const result = applicationAccessErrorResponse(error);

return NextResponse.json(
{ success: false, error: result.error },
{ status: result.status }
);
}
}