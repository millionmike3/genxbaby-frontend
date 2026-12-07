import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { getSupabaseServer } from "@/lib/supabase/server";
import {
  requireApplicationDocumentAccess,
  applicationAccessErrorResponse,
} from "@/lib/dal/application-document-access";

export const dynamic = "force-dynamic";

const MAX_FILE_SIZE = 10 * 1024 * 1024;

const ALLOWED_TYPES: Record<string, string> = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/png": "png",
};

export async function POST(req: NextRequest) {
  let uploadedPath: string | null = null;

  try {
    const contentType = req.headers.get("content-type") ?? "";

    if (!contentType.toLowerCase().includes("multipart/form-data")) {
      return NextResponse.json(
        { success: false, error: "Expected a multipart file upload" },
        { status: 415 }
      );
    }

    const form = await req.formData();
    const file = form.get("file");
    const docId = form.get("docId");
    const applicationId = form.get("applicationId");

    if (
      !(file instanceof File) ||
      typeof docId !== "string" ||
      !docId.trim() ||
      typeof applicationId !== "string" ||
      !applicationId.trim()
    ) {
      return NextResponse.json(
        { success: false, error: "File, document ID, and application ID are required" },
        { status: 400 }
      );
    }

    if (file.size <= 0 || file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { success: false, error: "File must be between 1 byte and 10 MB" },
        { status: 413 }
      );
    }

    const extension = ALLOWED_TYPES[file.type];

    if (!extension) {
      return NextResponse.json(
        { success: false, error: "Only PDF, JPEG, and PNG files are accepted" },
        { status: 415 }
      );
    }

    const { prisma, session, application } =
      await requireApplicationDocumentAccess(applicationId, {
        borrowerOnly: true,
      });

    if (!session.borrowerId) {
      return NextResponse.json(
        { success: false, error: "Borrower identity unavailable" },
        { status: 403 }
      );
    }

    const requirement = await prisma.documentRequirement.findFirst({
      where: {
        id: docId,
        applicationId: application.id,
      },
      select: {
        id: true,
        type: true,
        satisfied: true,
      },
    });

    if (!requirement) {
      return NextResponse.json(
        { success: false, error: "Document requirement not found" },
        { status: 404 }
      );
    }

    if (requirement.satisfied) {
      return NextResponse.json(
        { success: false, error: "This requirement is already satisfied" },
        { status: 409 }
      );
    }

    const bucket = process.env.SUPABASE_BUCKET;

    if (!bucket) {
      throw new Error("SUPABASE_BUCKET is not configured");
    }

    const safeName = file.name
      .replace(/[^a-zA-Z0-9._-]/g, "_")
      .slice(-100);

    const objectPath =
      `borrower-documents/${application.id}/${session.borrowerId}/` +
      `${randomUUID()}-${safeName || `document.${extension}`}`;

    const bytes = new Uint8Array(await file.arrayBuffer());
    const supabase = getSupabaseServer();

    const { error: storageError } = await supabase.storage
      .from(bucket)
      .upload(objectPath, bytes, {
        contentType: file.type,
        upsert: false,
      });

    if (storageError) {
      console.error("Private document upload failed:", storageError.message);
      return NextResponse.json(
        { success: false, error: "Document storage failed" },
        { status: 502 }
      );
    }

    uploadedPath = objectPath;

    const document = await prisma.$transaction(async (tx) => {
      const created = await tx.borrowerDocument.create({
        data: {
          borrowerId: session.borrowerId!,
          applicationId: application.id,
          type: requirement.type,
          fileUrl: objectPath,
          status: "uploaded",
        },
      });

      await tx.documentRequirement.update({
        where: { id: requirement.id },
        data: { satisfied: true },
      });

      return created;
    });

    return NextResponse.json({
      success: true,
      document: {
        id: document.id,
        type: document.type,
        status: document.status,
        uploadedAt: document.uploadedAt,
      },
    });
  } catch (error) {
    if (uploadedPath) {
      try {
        const bucket = process.env.SUPABASE_BUCKET;
        if (bucket) {
          const supabase = getSupabaseServer();
          const { error: cleanupError } = await supabase.storage
            .from(bucket)
            .remove([uploadedPath]);

          if (cleanupError) {
            console.error("Document storage cleanup failed:", cleanupError.message);
          }
        }
      } catch (cleanupError) {
        console.error("Document storage cleanup error:", cleanupError);
      }
    }

    const result = applicationAccessErrorResponse(error);

    return NextResponse.json(
      { success: false, error: result.error },
      { status: result.status }
    );
  }
}