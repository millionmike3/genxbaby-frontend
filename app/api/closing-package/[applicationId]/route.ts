import { NextResponse } from "next/server";
import JSZip from "jszip";
import { getSupabaseServer } from "@/lib/supabase/server";
import {
  requireApplicationDocumentAccess,
  applicationAccessErrorResponse,
} from "@/lib/dal/application-document-access";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ applicationId: string }>;
};

type PackageDocument = {
  id: string;
  type: string;
  path: string;
  source: "Document" | "BorrowerDocument";
  uploadedAt: Date;
};

function safeFilename(value: string) {
  return value
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .replace(/^\.+/, "")
    .slice(-120) || "document";
}

function isApplicationStoragePath(path: string, applicationId: string) {
  return (
    path.startsWith(`borrower-documents/${applicationId}/`) &&
    !path.includes("..") &&
    !path.includes("\\")
  );
}

async function buildPackage(
  applicationId: string,
  documents: PackageDocument[],
  missing: Array<{ id: string; type: string; reason: string }>
) {
  const bucket = process.env.SUPABASE_BUCKET;
  if (!bucket) throw new Error("SUPABASE_BUCKET is not configured");

  const supabase = getSupabaseServer();
  const zip = new JSZip();
  const included: Array<{
    id: string;
    type: string;
    source: string;
    filename: string;
    uploadedAt: string;
  }> = [];
  const excluded = [...missing];

  let totalBytes = 0;
  let index = 0;

  for (const document of documents) {
    if (!isApplicationStoragePath(document.path, applicationId)) {
      excluded.push({
        id: document.id,
        type: document.type,
        reason: "File is not stored in this application's private document folder.",
      });
      continue;
    }

    const { data, error } = await supabase.storage
      .from(bucket)
      .download(document.path);

    if (error || !data) {
      excluded.push({
        id: document.id,
        type: document.type,
        reason: "Stored file could not be retrieved.",
      });
      continue;
    }

    const bytes = new Uint8Array(await data.arrayBuffer());
    totalBytes += bytes.byteLength;

    if (totalBytes > 100 * 1024 * 1024) {
      throw new Error("Closing package exceeds the 100 MB package limit.");
    }

    index += 1;
    const extension = document.path.match(/\.[a-zA-Z0-9]{1,8}$/)?.[0] ?? "";
    const filename = `${String(index).padStart(2, "0")}_${safeFilename(document.type)}_${safeFilename(document.id)}${extension}`;

    zip.file(`documents/${filename}`, bytes);

    included.push({
      id: document.id,
      type: document.type,
      source: document.source,
      filename: `documents/${filename}`,
      uploadedAt: document.uploadedAt.toISOString(),
    });
  }

  const manifest = {
    applicationId,
    generatedAt: new Date().toISOString(),
    documentCount: included.length,
    included,
    excluded,
  };

  zip.file("manifest.json", JSON.stringify(manifest, null, 2));

  const output = await zip.generateAsync({
    type: "uint8array",
    compression: "DEFLATE",
    compressionOptions: { level: 6 },
  });

  const responseBody = new ArrayBuffer(output.byteLength);
  new Uint8Array(responseBody).set(output);

  return new NextResponse(responseBody, {
    status: 200,
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="closing-package-${safeFilename(applicationId)}.zip"`,
      "Content-Length": String(output.byteLength),
      "Cache-Control": "private, no-store",
      "X-Closing-Package-Documents": String(included.length),
    },
  });
}

// Borrower download: approved documents only, after Clear to Close.
export async function GET(
  _request: Request,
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

    const { prisma } = await requireApplicationDocumentAccess(
      applicationId,
      { borrowerOnly: true }
    );

    const application = await prisma.application.findUnique({
      where: { id: applicationId },
      select: { milestone: true },
    });

    if (
      application?.milestone?.trim().toLowerCase() !==
      "clear to close"
    ) {
      return NextResponse.json(
        { success: false, error: "Closing package is not available until Clear to Close." },
        { status: 403 }
      );
    }

    const approved = await prisma.borrowerDocument.findMany({
      where: {
        applicationId,
        status: { equals: "approved", mode: "insensitive" },
      },
      select: {
        id: true,
        type: true,
        fileUrl: true,
        uploadedAt: true,
      },
      orderBy: { uploadedAt: "asc" },
    });

    const documents: PackageDocument[] = approved.map((doc) => ({
      id: doc.id,
      type: doc.type,
      path: doc.fileUrl,
      source: "BorrowerDocument",
      uploadedAt: doc.uploadedAt,
    }));

    if (!documents.length) {
      return NextResponse.json(
        { success: false, error: "No approved closing documents are available yet." },
        { status: 404 }
      );
    }

    return await buildPackage(applicationId, documents, []);
  } catch (error) {
    const result = applicationAccessErrorResponse(error);
    return NextResponse.json(
      { success: false, error: result.error },
      { status: result.status }
    );
  }
}

// Admin/staff package generation: caller explicitly selects document IDs.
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

    if (!["ADMIN", "OWNER", "UNDERWRITER"].includes(session.role)) {
      return NextResponse.json(
        { success: false, error: "You are not authorized to generate an administrative closing package." },
        { status: 403 }
      );
    }

    const body = await request.json().catch(() => null);
    const selectedIds = body?.documentIds;

    if (
      !Array.isArray(selectedIds) ||
      selectedIds.length === 0 ||
      selectedIds.length > 100 ||
      selectedIds.some((id: unknown) => typeof id !== "string" || !id.trim())
    ) {
      return NextResponse.json(
        { success: false, error: "Select between 1 and 100 valid document IDs." },
        { status: 400 }
      );
    }

    const uniqueIds = [...new Set(selectedIds as string[])];

    const [storedDocuments, borrowerDocuments] = await Promise.all([
      prisma.document.findMany({
        where: { applicationId, id: { in: uniqueIds } },
        select: { id: true, type: true, url: true, createdAt: true },
      }),
      prisma.borrowerDocument.findMany({
        where: { applicationId, id: { in: uniqueIds } },
        select: { id: true, type: true, fileUrl: true, uploadedAt: true },
      }),
    ]);

    const foundIds = new Set([
      ...storedDocuments.map((doc) => doc.id),
      ...borrowerDocuments.map((doc) => doc.id),
    ]);

    const missing = uniqueIds
      .filter((id) => !foundIds.has(id))
      .map((id) => ({
        id,
        type: "Unknown",
        reason: "Document was not found for this application.",
      }));

    const documents: PackageDocument[] = [
      ...storedDocuments.map((doc) => ({
        id: doc.id,
        type: doc.type,
        path: doc.url,
        source: "Document" as const,
        uploadedAt: doc.createdAt,
      })),
      ...borrowerDocuments.map((doc) => ({
        id: doc.id,
        type: doc.type,
        path: doc.fileUrl,
        source: "BorrowerDocument" as const,
        uploadedAt: doc.uploadedAt,
      })),
    ];

    return await buildPackage(applicationId, documents, missing);
  } catch (error) {
    if (error instanceof Error && error.message.includes("100 MB")) {
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 413 }
      );
    }

    const result = applicationAccessErrorResponse(error);
    return NextResponse.json(
      { success: false, error: result.error },
      { status: result.status }
    );
  }
}
