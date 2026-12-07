import "server-only";

import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";

export async function requireAdminApiAccess(): Promise<NextResponse | null> {
  const session = await auth();

  if (!session) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401 }
    );
  }

  if (session.role !== "ADMIN" && session.role !== "OWNER") {
    return NextResponse.json(
      { error: "Forbidden" },
      { status: 403 }
    );
  }

  return null;
}