import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  return NextResponse.json(
    {
      success: false,
      error: "Automatic underwriting decisions must be requested through the underwriting worker integration. No local decision engine is configured in this frontend.",
    },
    { status: 501 }
  );
}
