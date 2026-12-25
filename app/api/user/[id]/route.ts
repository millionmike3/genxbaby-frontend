import { NextRequest, NextResponse } from "next/server";
import { DAL } from "@/lib/dal";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const [user, scores, fraud] = await Promise.all([
      DAL.User.Basic.getById(id),
      DAL.User.Scores.getRiskScore(id),
      DAL.User.Fraud.getFraudProfile(id),
    ]);

    if (!user) {
      return NextResponse.json(
        { success: false, error: "User not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: { user, scores, fraud },
    });
  } catch (error) {
    console.error("User API Error:", error);
    return NextResponse.json(
      { success: false, error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
