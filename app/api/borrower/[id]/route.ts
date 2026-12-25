import { NextRequest, NextResponse } from "next/server";
import { DAL } from "@/lib/dal";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const [borrower, apps, analytics] = await Promise.all([
      DAL.Borrower.Basic.getById(id),
      DAL.Borrower.Applications.getWithApplications(id),
      DAL.Borrower.Scores.getAnalytics(id),
    ]);

    if (!borrower) {
      return NextResponse.json(
        { success: false, error: "Borrower not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: { borrower, apps, analytics },
    });
  } catch (error) {
    console.error("Borrower API Error:", error);
    return NextResponse.json(
      { success: false, error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
