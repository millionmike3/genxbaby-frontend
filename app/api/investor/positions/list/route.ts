import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getPrisma } from "@/lib/db/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await auth();

    if (!session || session.role !== "INVESTOR") {
      return NextResponse.json({ error: "Investor access required" }, { status: 403 });
    }

    const userId = session.userId;

    if (!Number.isSafeInteger(userId) || userId <= 0) {
      return NextResponse.json({ error: "Invalid user identity" }, { status: 401 });
    }

    const prisma = await getPrisma();

    const investor = await prisma.investor.findFirst({
      where: { userId },
      select: { id: true },
    });

    if (!investor) {
      return NextResponse.json({ error: "Investor profile not found" }, { status: 404 });
    }

    const onboarding = await prisma.investorOnboarding.findFirst({
      where: { investorId: investor.id },
      orderBy: { createdAt: "desc" },
      select: { status: true },
    });

    if (onboarding?.status !== "APPROVED") {
      return NextResponse.json({ error: "Investor onboarding approval required" }, { status: 403 });
    }

    // Position.investorId references User.id, so this query correctly uses userId.
    const positions = await prisma.position.findMany({
      where: { investorId: userId },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(
      { positions },
      { headers: { "Cache-Control": "private, no-store" } }
    );
  } catch (error) {
    console.error("INVESTOR POSITIONS ERROR:", error);
    return NextResponse.json(
      { error: "Unable to retrieve investor positions." },
      { status: 500 }
    );
  }
}
