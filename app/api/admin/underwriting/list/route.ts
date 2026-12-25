import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getPrisma } from "@/lib/prisma";

export async function GET() {
  try {
    const session = await auth();

    if (!session || !["ADMIN", "OWNER"].includes(session.role)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const prisma = await getPrisma();

    const applications = await prisma.application.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        borrower: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
          },
        },
        underwriting: true,
        scoreRecords: {
          orderBy: { createdAt: "desc" },
          take: 1,
        },
      },
    });

    const items = applications.map((application) => ({
      application,
      borrower: application.borrower,
      underwriting: application.underwriting,
      score: application.scoreRecords[0] ?? null,
    }));

    return NextResponse.json({
      success: true,
      items,
    });
  } catch (error) {
    console.error("UNDERWRITING LIST ERROR:", error);
    return NextResponse.json(
      { success: false, error: "Failed to load underwriting applications" },
      { status: 500 }
    );
  }
}
