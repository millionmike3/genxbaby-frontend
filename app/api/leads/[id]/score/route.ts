
import { NextResponse } from "next/server";
import { calculateAndPersistLeadScore } from "@/lib/services/leads/scoring";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const result = await calculateAndPersistLeadScore(id);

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
