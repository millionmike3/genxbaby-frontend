import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json(
    { error: "This login endpoint is retired. Use the central authentication flow." },
    {
      status: 410,
      headers: { "Cache-Control": "no-store" },
    }
  );
}
