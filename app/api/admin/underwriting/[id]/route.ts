
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { jwtVerify } from "jose";

import { getPrisma } from "@/lib/prisma";

/* ============================
   Fraud Flags
============================ */
function getFraudFlags(app: any, score: any): string[] {
  const flags: string[] = [];

  if (!app.employer) {
    flags.push("Missing employer");
  }

  if (!app.city) {
    flags.push("Missing city");
  }

  if (app.loanAmount > app.income * 3) {
    flags.push("Loan amount exceeds 3× income");
  }

  if ((app.dti ?? 0) > 45) {
    flags.push("High DTI (>45%)");
  }

  if ((score.fraudScore ?? 0) > 150) {
    flags.push("High fraud score");
  }

  return flags;
}

/* ============================
   Persona Clustering
============================ */
function getPersona(app: any, score: any): string {
  const { loanAmount, income, dti } = app;
  const { riskScore, fraudScore, impulsivenessScore } = score;

  if ((fraudScore ?? 0) > 150) {
    return "Potential Fraud";
  }

  if ((impulsivenessScore ?? 0) > 90) {
    return "High Impulsiveness";
  }

  if (dti != null && dti > 45) {
    return "High Risk";
  }

  if ((income ?? 0) < 3000 && (loanAmount ?? 0) > 15000) {
    return "Low Income / High Ask";
  }

  if ((riskScore ?? 0) > 720) {
    return "Stable Earner";
  }

  return "General Borrower";
}

/* ============================
   GET Route
============================ */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: applicationId } = await params;

    if (!applicationId) {
      return NextResponse.json(
        { error: "Application ID is required" },
        { status: 400 }
      );
    }

    /* ============================
       Admin JWT Authentication
    ============================ */
    const cookieStore = await cookies();
    const token = cookieStore.get("auth_token")?.value ?? null;

    if (!token) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    let payload: any;

    try {
      const { JWT_SECRET } = await import("@/lib/jwt");
      const verified = await jwtVerify(token, JWT_SECRET);
      payload = verified.payload;
    } catch {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    if (payload.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Forbidden" },
        { status: 403 }
      );
    }

    const prisma = getPrisma();

    /* ============================
       Fetch Application
    ============================ */
    const application = await prisma.application.findUnique({
      where: { id: applicationId },
      include: {
        borrower: true,
      },
    });

    if (!application) {
      return NextResponse.json(
        { error: "Application not found" },
        { status: 404 }
      );
    }

    /* ============================
       Fetch Application Score
    ============================ */
    const score = await prisma.scoringResult.findUnique({
      where: { applicationId },
    });

    if (!score) {
      return NextResponse.json(
        { error: "Score not found for this application" },
        { status: 404 }
      );
    }

    /* ============================
       Fraud Flags + Persona
    ============================ */
    const fraudFlags = getFraudFlags(application, score);
    const persona = getPersona(application, score);

    /* ============================
       Application Timeline
    ============================ */
    const timeline = application.borrowerId
      ? await prisma.application.findMany({
          where: { borrowerId: application.borrowerId },
          orderBy: { createdAt: "desc" },
        })
      : [];

    /* ============================
       Document Status (placeholder)
    ============================ */
    const documents = [
      {
        id: "id",
        type: "Government ID",
        status: "Missing",
        uploadedAt: null,
      },
      {
        id: "paystubs",
        type: "Paystubs (30 days)",
        status: "Missing",
        uploadedAt: null,
      },
      {
        id: "bank",
        type: "Bank Statements (60 days)",
        status: "Missing",
        uploadedAt: null,
      },
      {
        id: "w2",
        type: "W‑2 / 1099",
        status: "Missing",
        uploadedAt: null,
      },
      {
        id: "utility",
        type: "Utility Bill",
        status: "Missing",
        uploadedAt: null,
      },
    ];

    return NextResponse.json({
      success: true,
      borrower: application.borrower,
      application,
      score,
      fraudFlags,
      persona,
      timeline,
      documents,
    });
  } catch (error) {
    console.error("ADMIN UNDERWRITING DETAIL ERROR:", error);

    return NextResponse.json(
      { error: "Failed to retrieve underwriting application" },
      { status: 500 }
    );
  }
}
