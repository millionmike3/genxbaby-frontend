
import { NextRequest, NextResponse } from "next/server";
import { calculateAndPersistLeadScore } from "@/lib/services/leads/scoring";

export async function POST(request: NextRequest) {
  try {
    const body: unknown = await request.json();

    if (
      typeof body !== "object" ||
      body === null ||
      !("leadId" in body) ||
      typeof body.leadId !== "string" ||
      !body.leadId.trim()
    ) {
      return NextResponse.json(
        { error: "A valid leadId is required" },
        { status: 400 }
      );
    }

    const result = await calculateAndPersistLeadScore(body.leadId);

    if (!result) {
      return NextResponse.json(
        { error: "Lead not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { success: true, ...result },
      {
        status: 200,
        headers: { "Cache-Control": "private, no-store" },
      }
    );
  } catch (error) {
    console.error("Lead scoring failed:", error);

    return NextResponse.json(
      { error: "Failed to calculate lead score" },
      { status: 500 }
    );
  }
}
