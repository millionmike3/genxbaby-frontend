import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await auth();

    if (!session || session.role !== "UNDERWRITER") {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const applications = await prisma.application.findMany({
      take: 100,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        createdAt: true,
        status: true,
        milestone: true,
        loanAmount: true,
        loanPurpose: true,
        propertyAddress: true,
        propertyCity: true,
        propertyState: true,
        propertyZip: true,
        propertyType: true,
        occupancy: true,
        underwriting: {
          select: {
            id: true,
            status: true,
          },
        },
        borrower: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            fullName: true,
            email: true,
            phone: true,
          },
        },
      },
    });

    return NextResponse.json({
      success: true,
      data: applications,
    });
  } catch (error) {
    console.error("Underwriter queue error:", error);

    return NextResponse.json(
      { success: false, error: "Unable to load underwriting queue" },
      { status: 500 }
    );
  }
}
