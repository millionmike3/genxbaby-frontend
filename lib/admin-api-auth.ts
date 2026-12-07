import "server-only";

import { NextResponse } from "next/server";


export async function requireAdminApiAccess(): Promise<NextResponse | null> {
  const { auth } = await import('@/lib/auth');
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