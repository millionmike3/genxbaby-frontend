import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json(
    { error: "Pricing summary generation is not currently available." },
    {
      status: 410,
      headers: { "Cache-Control": "no-store" },
    }
  );
}
