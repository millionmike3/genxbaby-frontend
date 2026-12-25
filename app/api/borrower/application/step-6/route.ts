import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/db/prisma";
import { auth } from "@/lib/auth";

export async function POST(req: Request) {
  const session = await auth();

  if (!session || session.role !== "BORROWER" || !session.borrowerId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const data = await req.formData();

  const propertyAddress = String(data.get("propertyAddress") ?? "").trim();
  const propertyCity = String(data.get("propertyCity") ?? "").trim();
  const propertyState = String(data.get("propertyState") ?? "").trim();
  const propertyZip = String(data.get("propertyZip") ?? "").trim();
  const propertyType = String(data.get("propertyType") ?? "").trim();
  const occupancyType = String(data.get("occupancyType") ?? "").trim();
  const estimatedValueRaw = String(data.get("estimatedValue") ?? "").trim();
  const estimatedValue = Number(estimatedValueRaw);

  if (
    !propertyAddress ||
    !propertyCity ||
    !propertyState ||
    !propertyZip ||
    !propertyType ||
    !occupancyType ||
    !estimatedValueRaw ||
    !Number.isSafeInteger(estimatedValue) ||
    estimatedValue < 0
  ) {
    return NextResponse.json(
      { error: "Please provide valid property details." },
      { status: 400 }
    );
  }

  const prisma = await getPrisma();

  const application = await prisma.application.findFirst({
    where: {
      id: String(data.get("applicationId") ?? ""),
      borrowerId: session.borrowerId,
    },
    select: { id: true },
  });

  if (!application) {
    return NextResponse.json(
      { error: "Application not found." },
      { status: 404 }
    );
  }

  await prisma.$transaction(async (tx) => {
    const existingProperty = await tx.borrowerProperty.findFirst({
      where: {
        borrowerId: session.borrowerId!,
        applicationId: application.id,
      },
      select: { id: true },
    });

    const propertyData = {
      propertyAddress,
      propertyCity,
      propertyState,
      propertyZip,
      propertyType,
      occupancyType,
      estimatedValue,
    };

    if (existingProperty) {
      await tx.borrowerProperty.update({
        where: { id: existingProperty.id },
        data: propertyData,
      });
    } else {
      await tx.borrowerProperty.create({
        data: {
          borrowerId: session.borrowerId!,
          applicationId: application.id,
          ...propertyData,
        },
      });
    }

    await tx.application.update({
      where: { id: application.id },
      data: {
        propertyAddress,
        propertyCity,
        propertyState,
        propertyZip,
        propertyType,
        occupancy: occupancyType,
        propertyValue: estimatedValue,
      },
    });

    await tx.fraudEvent.create({
      data: {
        userId: session.userId,
        applicationId: application.id,
        eventType: "PROPERTY_UPDATE",
        metadata: {
          propertyAddress,
          propertyType,
          occupancyType,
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
          eventType: "PROPERTY_UPDATE",
          payload: {
            applicationId: application.id,
            propertyAddress,
          },
        },
      });
    }
  });

  return NextResponse.redirect(
    new URL("/borrower/application/step-7", req.url)
  );
}
