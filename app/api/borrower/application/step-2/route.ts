import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

export const dynamic = "force-dynamic";

const employmentTypes = [
  "W2",
  "SELF_EMPLOYED",
  "CONTRACTOR",
  "GIG_WORKER",
  "MILITARY",
  "RETIRED",
  "UNEMPLOYED",
] as const;

const employmentStatuses = [
  "CURRENT",
  "FORMER",
  "LEAVE_OF_ABSENCE",
  "TERMINATED",
] as const;

export async function POST(request: Request) {
  const session = await getSession();

  if (!session) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  if (session.role !== "BORROWER" || !session.borrowerId) {
    return NextResponse.redirect(new URL("/unauthorized", request.url));
  }

  const formData = await request.formData();

  const employerName = String(formData.get("employerName") ?? "").trim();
  const title = String(formData.get("title") ?? "").trim();
  const employmentType = String(formData.get("employmentType") ?? "");
  const employmentStatus = String(formData.get("employmentStatus") ?? "");
  const startDateValue = String(formData.get("startDate") ?? "");
  const endDateValue = String(formData.get("endDate") ?? "");

  if (!employerName || !startDateValue) {
    return NextResponse.json(
      { error: "Employer name and start date are required." },
      { status: 400 }
    );
  }

  if (
    !employmentTypes.includes(employmentType as (typeof employmentTypes)[number]) ||
    !employmentStatuses.includes(employmentStatus as (typeof employmentStatuses)[number])
  ) {
    return NextResponse.json(
      { error: "Invalid employment type or status." },
      { status: 400 }
    );
  }

  const startDate = new Date(`${startDateValue}T12:00:00.000Z`);
  const endDate = endDateValue
    ? new Date(`${endDateValue}T12:00:00.000Z`)
    : null;

  if (
    Number.isNaN(startDate.getTime()) ||
    (endDate && Number.isNaN(endDate.getTime())) ||
    (endDate && endDate < startDate)
  ) {
    return NextResponse.json(
      { error: "Please provide valid employment dates." },
      { status: 400 }
    );
  }

  const prisma = getPrisma();

  const application = await prisma.application.findFirst({
    where: { borrowerId: session.borrowerId },
    orderBy: { createdAt: "desc" },
  });

  if (!application) {
    return NextResponse.redirect(new URL("/borrower/application", request.url));
  }

  await prisma.borrowerEmployment.create({
    data: {
      borrowerId: session.borrowerId,
      applicationId: application.id,
      employerName,
      title: title || null,
      employmentType: employmentType as (typeof employmentTypes)[number],
      employmentStatus: employmentStatus as (typeof employmentStatuses)[number],
      startDate,
      endDate,
      selfEmployed: employmentType === "SELF_EMPLOYED",
      isPrimaryEmployment: true,
    },
  });

  return NextResponse.redirect(
    new URL("/borrower/application/step-3", request.url),
    303
  );
}
