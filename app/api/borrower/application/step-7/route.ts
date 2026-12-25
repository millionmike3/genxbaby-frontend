import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

export const dynamic = "force-dynamic";

const loanPurposes = [
  "PURCHASE",
  "REFINANCE_RATE_TERM",
  "REFINANCE_CASH_OUT",
] as const;

function parseOptionalAmount(value: FormDataEntryValue | null) {
  if (value === null || value === "") return null;

  const amount = Number(value);

  if (
    !Number.isSafeInteger(amount) ||
    amount < 0
  ) {
    return undefined;
  }

  return amount;
}

export async function POST(request: Request) {
  const session = await getSession();

  if (!session) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  if (session.role !== "BORROWER" || !session.borrowerId) {
    return NextResponse.redirect(new URL("/unauthorized", request.url));
  }

  const formData = await request.formData();

  const purpose = String(formData.get("purpose") ?? "");
  const purchasePrice = parseOptionalAmount(formData.get("purchasePrice"));
  const loanAmount = parseOptionalAmount(formData.get("loanAmount"));

  if (
    !loanPurposes.includes(purpose as (typeof loanPurposes)[number]) ||
    purchasePrice === undefined ||
    loanAmount === undefined
  ) {
    return NextResponse.json(
      { error: "Please provide a valid loan purpose and non-negative amounts." },
      { status: 400 }
    );
  }

  const prisma = getPrisma();

  const application = await prisma.application.findFirst({
    where: { borrowerId: session.borrowerId },
    orderBy: { createdAt: "desc" },
    include: { underwriting: true },
  });

  if (!application) {
    return NextResponse.redirect(new URL("/borrower/application", request.url));
  }

  await prisma.$transaction(async (tx) => {
    await tx.application.update({
      where: { id: application.id },
      data: {
        loanPurpose: purpose,
        purchasePrice,
        loanAmount,
      },
    });

    await tx.fraudEvent.create({
      data: {
        applicationId: application.id,
        eventType: "PURPOSE_UPDATE",
        metadata: {
          loanPurpose: purpose,
          purchasePrice,
          loanAmount,
          source: "BORROWER_APPLICATION_STEP_7",
        },
      },
    });

    await tx.underwritingEvent.create({
      data: {
        underwritingCaseId: application.underwriting?.id ?? null,
        eventType: "BORROWER_LOAN_DETAILS_UPDATED",
        payload: {
          applicationId: application.id,
          loanPurpose: purpose,
          purchasePrice,
          loanAmount,
        },
      },
    });
  });

  return NextResponse.redirect(
    new URL("/borrower/application/step-8", request.url),
    303
  );
}
