import { randomUUID } from "crypto";
import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/db/prisma";
import { getSession } from "@/lib/session";
import { getSupabaseServer } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const ALLOWED_TYPES = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
]);

function redirectWithStatus(req: Request, status: string) {
  return NextResponse.redirect(
    new URL(`/investor/onboarding?status=${status}`, req.url),
    303
  );
}

export async function POST(req: Request) {
  const session = await getSession();

  if (!session) {
    return NextResponse.redirect(new URL("/login", req.url), 303);
  }

  if (session.role !== "INVESTOR") {
    return NextResponse.redirect(new URL("/unauthorized", req.url), 303);
  }

  let uploadedObjectPath: string | null = null;
  let bucket: string | null = null;

  try {
    const data = await req.formData();

    const fullName = String(data.get("fullName") ?? "").trim();
    const email = String(data.get("email") ?? "").trim().toLowerCase();
    const phone = String(data.get("phone") ?? "").trim();
    const accreditedRaw = String(data.get("accredited") ?? "");
    const profile = String(data.get("profile") ?? "");
    const commitmentRaw = String(data.get("initialCommitment") ?? "").trim();
    const kycDoc = data.get("kycDoc");

    if (
      !fullName ||
      fullName.length > 150 ||
      !email ||
      email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      !phone ||
      phone.length > 30 ||
      !["yes", "no"].includes(accreditedRaw) ||
      !["CONSERVATIVE", "BALANCED", "AGGRESSIVE"].includes(profile)
    ) {
      return redirectWithStatus(req, "invalid-input");
    }

    let initialCommitment: number | null = null;

    if (commitmentRaw !== "") {
      initialCommitment = Number(commitmentRaw);

      if (
        !Number.isFinite(initialCommitment) ||
        initialCommitment < 0 ||
        initialCommitment > 1_000_000_000
      ) {
        return redirectWithStatus(req, "invalid-commitment");
      }
    }

    if (
      !kycDoc ||
      typeof kycDoc === "string" ||
      typeof kycDoc.arrayBuffer !== "function" ||
      kycDoc.size <= 0 ||
      kycDoc.size > MAX_FILE_SIZE ||
      !ALLOWED_TYPES.has(kycDoc.type)
    ) {
      return redirectWithStatus(req, "invalid-document");
    }

    bucket = process.env.SUPABASE_BUCKET;

    if (!bucket) {
      console.error("Investor onboarding: SUPABASE_BUCKET is not configured.");
      return redirectWithStatus(req, "storage-unavailable");
    }

    const safeName = kycDoc.name
      .replace(/[^a-zA-Z0-9._-]/g, "_")
      .slice(-100);

    uploadedObjectPath =
      `investor-documents/${session.userId}/${randomUUID()}-${safeName}`;

    const supabase = getSupabaseServer();
    const bytes = Buffer.from(await kycDoc.arrayBuffer());

    const { error: uploadError } = await supabase.storage
      .from(bucket)
      .upload(uploadedObjectPath, bytes, {
        contentType: kycDoc.type,
        upsert: false,
      });

    if (uploadError) {
      console.error("Investor KYC upload failed:", uploadError.message);
      return redirectWithStatus(req, "upload-failed");
    }

    const prisma = await getPrisma();

    const details = {
      fullName,
      email,
      phone,
      accredited: accreditedRaw === "yes",
      profile,
      initialCommitment,
      kycDocument: {
        bucket,
        objectPath: uploadedObjectPath,
        originalName: safeName,
        contentType: kycDoc.type,
        size: kycDoc.size,
        uploadedAt: new Date().toISOString(),
      },
      submittedByUserId: session.userId,
    };

    await prisma.$transaction(async (tx) => {
      let investor = await tx.investor.findFirst({
        where: { userId: session.userId },
        orderBy: { id: "asc" },
      });

      if (investor) {
        investor = await tx.investor.update({
          where: { id: investor.id },
          data: {
            name: fullName,
            email,
            phone,
          },
        });
      } else {
        investor = await tx.investor.create({
          data: {
            userId: session.userId,
            name: fullName,
            email,
            phone,
          },
        });
      }

      const latestOnboarding = await tx.investorOnboarding.findFirst({
        where: {
          investorId: investor.id,
          status: "PENDING",
        },
        orderBy: { createdAt: "desc" },
      });

      if (latestOnboarding) {
        await tx.investorOnboarding.update({
          where: { id: latestOnboarding.id },
          data: {
            notes: JSON.stringify(details),
          },
        });
      } else {
        await tx.investorOnboarding.create({
          data: {
            investorId: investor.id,
            status: "PENDING",
            notes: JSON.stringify(details),
          },
        });
      }

      await tx.fraudEvent.create({
        data: {
          userId: session.userId,
          eventType: "INVESTOR_ONBOARDING",
          metadata: {
            investorId: investor.id,
            accreditedDeclared: accreditedRaw === "yes",
            profile,
            initialCommitment,
            kycDocumentUploaded: true,
          },
        },
      });
    });

    return NextResponse.redirect(
      new URL("/investor-portal?onboarding=submitted", req.url),
      303
    );
  } catch (error) {
    if (uploadedObjectPath && bucket) {
      try {
        const supabase = getSupabaseServer();
        await supabase.storage.from(bucket).remove([uploadedObjectPath]);
      } catch (cleanupError) {
        console.error("Investor KYC cleanup failed:", cleanupError);
      }
    }

    console.error("Investor onboarding submission failed:", error);
    return redirectWithStatus(req, "submission-failed");
  }
}
