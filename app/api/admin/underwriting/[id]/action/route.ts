
import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { jwtVerify } from "jose";

const JWT_SECRET = process.env.JWT_SECRET;

type UnderwritingAction = "approve" | "decline" | "request_docs";

const REQUIRED_DOCUMENTS = [
  "Government ID",
  "Paystubs (30 days)",
  "Bank Statements (60 days)",
  "W-2 / 1099",
  "Utility Bill",
];

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    /* ============================
       Route Parameters
    ============================ */
    const { id: applicationId } = await params;

    if (!applicationId) {
      return NextResponse.json(
        { error: "Application ID is required" },
        { status: 400 }
      );
    }

    /* ============================
       Authentication
    ============================ */
    if (!JWT_SECRET || JWT_SECRET.length < 32) {
      console.error("JWT_SECRET is missing or invalid");
      return NextResponse.json(
        { error: "Authentication service unavailable" },
        { status: 503 }
      );
    }

    const cookieHeader = req.headers.get("cookie") ?? "";

    const token = cookieHeader
      .split(";")
      .map((cookie) => cookie.trim())
      .find((cookie) => cookie.startsWith("auth_token="))
      ?.slice("auth_token=".length);

    if (!token) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    let payload: any;

    try {
      const verified = await jwtVerify(
        token,
        new TextEncoder().encode(JWT_SECRET)
      );

      payload = verified.payload;
    } catch {
      return NextResponse.json(
        { error: "Invalid or expired session" },
        { status: 401 }
      );
    }

    if (payload.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Forbidden" },
        { status: 403 }
      );
    }

    const adminId = payload.userId;

    if (!Number.isInteger(adminId) || adminId <= 0) {
      return NextResponse.json(
        { error: "Invalid administrator identity" },
        { status: 401 }
      );
    }

    /* ============================
       Parse and Validate Action
    ============================ */
    let body: any;

    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON request body" },
        { status: 400 }
      );
    }

    const action = body.action as UnderwritingAction;

    if (
      !["approve", "decline", "request_docs"].includes(action)
    ) {
      return NextResponse.json(
        { error: "Invalid action: approve | decline | request_docs" },
        { status: 400 }
      );
    }

    if (
      body.notes !== undefined &&
      body.notes !== null &&
      typeof body.notes !== "string"
    ) {
      return NextResponse.json(
        { error: "Notes must be a string" },
        { status: 400 }
      );
    }

    const notes =
      typeof body.notes === "string" ? body.notes : null;

    /* ============================
       Fetch Application
    ============================ */
    const prisma = getPrisma();

    const application = await prisma.application.findUnique({
      where: { id: applicationId },
      select: { id: true },
    });

    if (!application) {
      return NextResponse.json(
        { error: "Application not found" },
        { status: 404 }
      );
    }

    /* ============================
       Determine Action
    ============================ */
    let newStatus: string;
    let auditAction: string;
    let successMessage: string;

    switch (action) {
      case "approve":
        newStatus = "Approved";
        auditAction = "Approved";
        successMessage = "Application approved";
        break;

      case "decline":
        newStatus = "Declined";
        auditAction = "Declined";
        successMessage = "Application declined";
        break;

      case "request_docs":
        newStatus = "Docs Required";
        auditAction = "Requested Documents";
        successMessage = "Documents requested";
        break;
    }

    /* ============================
       Update + Audit Atomically
    ============================ */
    await prisma.$transaction([
      prisma.application.update({
        where: { id: applicationId },
        data: {
          status: newStatus,
        },
      }),

      prisma.auditLog.create({
        data: {
          action: auditAction,
          actor: "ADMIN",
          target: applicationId,
          details: notes,
          adminId,
          metadata: {
            applicationId,
            underwritingAction: action,
          },
        },
      }),
    ]);

    /* ============================
       Response
    ============================ */
    return NextResponse.json({
      success: true,
      message: successMessage,
      ...(action === "request_docs"
        ? { required: REQUIRED_DOCUMENTS }
        : {}),
    });
  } catch (error) {
    console.error("UNDERWRITING ACTION ERROR:", error);

    return NextResponse.json(
      { error: "Failed to process underwriting action" },
      { status: 500 }
    );
  }
}
