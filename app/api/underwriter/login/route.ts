import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json(
    {
      success: false,
      error: "Legacy Underwriter login is retired. Use central authentication."
    },
    { status: 410 }
  );
}
