"use server";

import { requireRole } from "@/lib/auth";
import { getPrisma } from "@/lib/db/prisma";
import { revalidatePath } from "next/cache";

async function authorizeOwner() {
  return requireRole(["OWNER"]);
}

function validateApplicationId(applicationId: string) {
  if (
    typeof applicationId !== "string" ||
    applicationId.trim().length === 0
  ) {
    throw new Error("Invalid application ID.");
  }
}

function actorMetadata(session: Awaited<ReturnType<typeof authorizeOwner>>) {
  return {
    actorUserId: session.userId,
    actorOwnerId: session.ownerId,
    actorRole: session.role,
    actorName: session.fullName,
    actorEmail: session.email,
  };
}

export async function approveApplication(applicationId: string) {
  const session = await authorizeOwner();
  validateApplicationId(applicationId);

  const prisma = await getPrisma();

  await prisma.$transaction([
    prisma.application.update({
      where: { id: applicationId },
      data: {
        status: "approved",
        underwritingStatus: "approved",
        updatedAt: new Date(),
      },
    }),
    prisma.timelineEvent.create({
      data: {
        applicationId,
        type: "owner_application_approved",
        message: "Application approved by Owner.",
        metadata: actorMetadata(session),
      },
    }),
  ]);

  revalidatePath("/owner/applications");
  revalidatePath(`/owner/applications/${applicationId}`);
}

export async function denyApplication(applicationId: string) {
  const session = await authorizeOwner();
  validateApplicationId(applicationId);

  const prisma = await getPrisma();

  await prisma.$transaction([
    prisma.application.update({
      where: { id: applicationId },
      data: {
        status: "denied",
        underwritingStatus: "denied",
        updatedAt: new Date(),
      },
    }),
    prisma.timelineEvent.create({
      data: {
        applicationId,
        type: "owner_application_denied",
        message: "Application denied by Owner.",
        metadata: actorMetadata(session),
      },
    }),
  ]);

  revalidatePath("/owner/applications");
  revalidatePath(`/owner/applications/${applicationId}`);
}

export async function returnForEdits(
  applicationId: string,
  reason: string
) {
  const session = await authorizeOwner();
  validateApplicationId(applicationId);

  if (typeof reason !== "string" || !reason.trim()) {
    throw new Error("A return reason is required.");
  }

  const normalizedReason = reason.trim();

  if (normalizedReason.length > 2000) {
    throw new Error("The return reason cannot exceed 2000 characters.");
  }

  const prisma = await getPrisma();

  await prisma.$transaction([
    prisma.application.update({
      where: { id: applicationId },
      data: {
        status: "returned",
        underwritingStatus: "needs_edits",
        updatedAt: new Date(),
      },
    }),
    prisma.timelineEvent.create({
      data: {
        applicationId,
        type: "returned_for_edits",
        message: normalizedReason,
        metadata: actorMetadata(session),
      },
    }),
  ]);

  revalidatePath("/owner/applications");
  revalidatePath(`/owner/applications/${applicationId}`);
}

