import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/db/prisma";
import { auth } from "@/lib/auth";

export async function POST(req: Request) {
  const session = await auth();

  if (!session || session.role !== "BORROWER" || !session.borrowerId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const data = await req.formData();
  const applicationId = String(data.get("applicationId") ?? "");

  if (!applicationId) {
    return NextResponse.json(
      { error: "Application ID is required." },
      { status: 400 }
    );
  }

  const prisma = await getPrisma();

  const application = await prisma.application.findFirst({
    where: {
      id: applicationId,
      borrowerId: session.borrowerId,
    },
    select: { id: true, status: true },
  });

  if (!application) {
    return NextResponse.json(
      { error: "Application not found." },
      { status: 404 }
    );
  }

  await prisma.$transaction(async (tx) => {
    await tx.application.update({
      where: { id: application.id },
      data: {
        status: "SUBMITTED",
        milestone: "Application Submitted",
      },
    });

    await tx.fraudEvent.create({
      data: {
        userId: session.userId,
        applicationId: application.id,
        eventType: "APPLICATION_SUBMITTED",
        metadata: {
          applicationId: application.id,
        },
      },
    });

    const underwritingCase = await tx.underwritingCase.findUnique({
      where: { applicationId: application.id },
      select: { id: true },
    });

    if (underwritingCase) {
      await tx.underwritingEvent.create({
        data: {
          underwritingCaseId: underwritingCase.id,
          eventType: "APPLICATION_SUBMITTED",
          payload: {
            applicationId: application.id,
            borrowerId: session.borrowerId,
          },
        },
      });
    }
  });

  return NextResponse.redirect(new URL("/borrower", req.url));
}
