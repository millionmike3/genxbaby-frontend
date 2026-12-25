import { NextRequest, NextResponse } from "next/server";
import { DAL } from "@/lib/dal";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const [lead, scores, events, behavior] = await Promise.all([
      DAL.Lead.Basic.getById(id),
      DAL.Lead.Scores.getScoring(id),
      DAL.Lead.Events.getEvents(id),
      DAL.Lead.Behavior.getBehaviorProfiles(id),
    ]);

    if (!lead) {
      return NextResponse.json(
        { success: false, error: "Lead not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: { lead, scores, events, behavior },
    });
  } catch (error) {
    console.error("Lead API Error:", error);
    return NextResponse.json(
      { success: false, error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
