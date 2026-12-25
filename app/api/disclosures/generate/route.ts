import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";

export async function POST() {
  const session = await auth();

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!["ADMIN", "OWNER"].includes(session.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  return NextResponse.json(
    {
      error: "Disclosure generation is temporarily disabled.",
      message:
        "The current PDF template has not been approved for mortgage disclosure issuance. Existing disclosure records remain available.",
    },
    { status: 409 }
  );
}
