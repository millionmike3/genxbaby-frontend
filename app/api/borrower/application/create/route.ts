import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getPrisma } from "@/lib/db/prisma";

export async function POST(): Promise<NextResponse> {
  try {
    const session = await auth();

    if (
      !session ||
      session.role !== "BORROWER" ||
      !session.borrowerId ||
      !Number.isSafeInteger(session.userId)
    ) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const prisma = getPrisma();

    // Require the exact borrower linked to this authenticated user.
    const borrower = await prisma.borrower.findFirst({
      where: {
        id: session.borrowerId,
        userId: session.userId,
      },
      select: { id: true },
    });

    if (!borrower) {
      return NextResponse.json(
        { success: false, error: "Borrower profile not found." },
        { status: 404 }
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      // Resume the most recent unfinished application for this borrower.
      const existing = await tx.application.findFirst({
        where: {
          borrowerId: borrower.id,
          status: {
            in: ["draft", "in_progress", "DRAFT", "IN_PROGRESS"],
          },
        },
        orderBy: { createdAt: "desc" },
        select: { id: true },
      });

      if (existing) {
        return {
          applicationId: existing.id,
          resumed: true,
        };
      }

      const application = await tx.application.create({
        data: {
          borrowerId: borrower.id,
          status: "in_progress",
          milestone: "Application In Progress",
        },
        select: { id: true },
      });

      await tx.timelineEvent.create({
        data: {
          applicationId: application.id,
          type: "APPLICATION_CREATED",
          message: "Borrower application started.",
          metadata: {
            borrowerId: borrower.id,
            createdByUserId: session.userId,
          },
        },
      });

      return {
        applicationId: application.id,
        resumed: false,
      };
    });

    return NextResponse.json({
      success: true,
      ...result,
    });
  } catch (error) {
    console.error("Borrower application create/resume error:", error);

    return NextResponse.json(
      { success: false, error: "Unable to start your application." },
      { status: 500 }
    );
  }
}
