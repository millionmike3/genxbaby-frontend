import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getPrisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  try {
    const session = await auth();

    if (!session || !["ADMIN", "OWNER"].includes(session.role)) {
      return NextResponse.json(
        { success: false, error: "Forbidden" },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const requestedLimit = Number(searchParams.get("limit") ?? 50);
    const limit = Number.isFinite(requestedLimit)
      ? Math.min(200, Math.max(1, Math.floor(requestedLimit)))
      : 50;

    const prisma = await getPrisma();

    const events = await prisma.fraudEvent.findMany({
      take: limit,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        userId: true,
        applicationId: true,
        eventType: true,
        signal: true,
        payload: true,
        metadata: true,
        anchorTxHash: true,
        createdAt: true,
      },
    });

    return NextResponse.json({ success: true, data: events });
  } catch (error) {
    console.error("Admin Fraud Error:", error);
    return NextResponse.json(
      { success: false, error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
