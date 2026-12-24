import { NextRequest, NextResponse } from "next/server";
import { DAL } from "@/lib/dal";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ checkNumber: string }> }
) {
  try {
    const { checkNumber } = await params;
    const check = await DAL.Banking.Check.getByCheckNumber(checkNumber);

    if (!check) {
      return NextResponse.json(
        { success: false, error: "Check not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: check });
  } catch (error) {
    console.error("Check Lookup Error:", error);
    return NextResponse.json(
      { success: false, error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
