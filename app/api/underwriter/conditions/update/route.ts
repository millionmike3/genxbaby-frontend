import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { recomputeAll } from "@/lib/milestoneEngine";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const session = await auth();

    if (!session || session.role !== "UNDERWRITER") {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    let body: unknown;

    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { success: false, error: "Invalid JSON body" },
        { status: 400 }
      );
    }

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json(
        { success: false, error: "Invalid request body" },
        { status: 400 }
      );
    }

    const { applicationId, conditionId, action } = body as {
      applicationId?: unknown;
      conditionId?: unknown;
      action?: unknown;
    };

    if (
      typeof applicationId !== "string" ||
      !applicationId.trim() ||
      typeof conditionId !== "string" ||
      !conditionId.trim()
    ) {
      return NextResponse.json(
        { success: false, error: "Application ID and condition ID are required" },
        { status: 400 }
      );
    }

    if (action === "WAIVE") {
      return NextResponse.json(
        {
          success: false,
          error: "Waiving conditions is not supported by the current database schema."
        },
        { status: 400 }
      );
    }

    let data: { satisfied: boolean };

    if (action === "SATISFY") {
      data = { satisfied: true };
    } else if (action === "REOPEN") {
      data = { satisfied: false };
    } else {
      return NextResponse.json(
        { success: false, error: "Unsupported condition action" },
        { status: 400 }
      );
    }

    const result = await prisma.documentRequirement.updateMany({
      where: {
        id: conditionId,
        applicationId,
        type: "CONDITION",
      },
      data,
    });

    if (result.count === 0) {
      return NextResponse.json(
        { success: false, error: "Condition not found for this application" },
        { status: 404 }
      );
    }

    await recomputeAll(applicationId);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Underwriter condition update failed:", error);

    return NextResponse.json(
      { success: false, error: "Unable to update condition" },
      { status: 500 }
    );
  }
}
