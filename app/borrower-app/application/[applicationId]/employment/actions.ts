"use server";

import { revalidatePath } from "next/cache";
import { requireBorrowerApplicationAccess } from "@/lib/dal/borrower-application-access";

function getFormString(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

const employmentTypeMap = {
  W2: "W2",
  "1099": "CONTRACTOR",
  CONTRACTOR: "CONTRACTOR",
  self_employed: "SELF_EMPLOYED",
  SELF_EMPLOYED: "SELF_EMPLOYED",
  gig_worker: "GIG_WORKER",
  GIG_WORKER: "GIG_WORKER",
  military: "MILITARY",
  MILITARY: "MILITARY",
  retired: "RETIRED",
  RETIRED: "RETIRED",
  unemployed: "UNEMPLOYED",
  UNEMPLOYED: "UNEMPLOYED",
} as const;

export async function saveEmployment(
  applicationId: string,
  formData: FormData
) {
  const { prisma, borrowerId } =
    await requireBorrowerApplicationAccess(applicationId);

  const rawEmploymentType = getFormString(formData, "employmentType");

  if (
    !Object.prototype.hasOwnProperty.call(
      employmentTypeMap,
      rawEmploymentType
    )
  ) {
    throw new Error("Please select a valid employment type.");
  }

  const employmentType =
    employmentTypeMap[
      rawEmploymentType as keyof typeof employmentTypeMap
    ];

  const isCurrentEmployment =
    employmentType !== "RETIRED" &&
    employmentType !== "UNEMPLOYED";

  const startDateValue = getFormString(formData, "startDate");
  let startDate: Date | null = null;

  if (startDateValue) {
    startDate = new Date(`${startDateValue}T00:00:00.000Z`);

    if (Number.isNaN(startDate.getTime())) {
      throw new Error("Please enter a valid employment start date.");
    }
  }

  const yearsValue = getFormString(formData, "yearsInProfession");
  let yearsInIndustry: number | null = null;

  if (yearsValue !== "") {
    yearsInIndustry = Number(yearsValue);

    if (
      !Number.isFinite(yearsInIndustry) ||
      yearsInIndustry < 0 ||
      yearsInIndustry > 999.99
    ) {
      throw new Error("Please enter valid years in profession.");
    }
  }

  const applicationUpdate = prisma.application.update({
    where: { id: applicationId },
    data: {
      status: "in_progress",
    },
  });

  if (!isCurrentEmployment) {
    const employmentHistoryUpdate =
      prisma.borrowerEmployment.updateMany({
        where: {
          applicationId,
          borrowerId,
          employmentStatus: "CURRENT",
        },
        data: {
          employmentStatus: "FORMER",
        },
      });

    await prisma.$transaction([
      employmentHistoryUpdate,
      applicationUpdate,
    ]);
  } else {
    const employerName = getFormString(formData, "employerName");

    if (!employerName) {
      throw new Error("Please enter your employer name.");
    }

    const employmentData = {
      employerName,
      title: getFormString(formData, "jobTitle") || null,
      employmentType,
      employmentStatus: "CURRENT" as const,
      startDate,
      yearsInIndustry,
    };

    const employmentSave = prisma.borrowerEmployment.upsert({
      where: {
        id: `${applicationId}-${borrowerId}`,
      },
      update: employmentData,
      create: {
        id: `${applicationId}-${borrowerId}`,
        applicationId,
        borrowerId,
        ...employmentData,
      },
    });

    await prisma.$transaction([
      employmentSave,
      applicationUpdate,
    ]);
  }

  revalidatePath(
    `/borrower-app/application/${applicationId}/employment`
  );
  revalidatePath(
    `/borrower-app/application/${applicationId}/review`
  );
}
