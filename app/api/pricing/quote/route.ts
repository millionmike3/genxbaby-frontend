import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json(
    { error: "This legacy pricing endpoint is retired." },
    {
      status: 410,
      headers: { "Cache-Control": "no-store" },
    }
  );
}
