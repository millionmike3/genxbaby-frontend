import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json(
    {
      success: false,
      error: "This upload endpoint has been retired. Use the secure document upload workflow.",
    },
    { status: 410 }
  );
}
