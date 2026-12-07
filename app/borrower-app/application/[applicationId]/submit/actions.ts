"use server";

import { revalidatePath } from "next/cache";
import { requireBorrowerApplicationAccess } from "@/lib/dal/borrower-application-access";

export async function submitApplication(applicationId: string) {
  const { prisma } = await requireBorrowerApplicationAccess(applicationId);

await prisma.application.update({
    where: { id: applicationId },
    data: {
      status: "submitted",
      updatedAt: new Date(),
    },
  });

  // OPTIONAL: Trigger scoring, fraud, workflow pipelines here
  // await prisma.applicationWorkflowAiLayer.create({ ... })

  revalidatePath(`/borrower-app/application/${applicationId}/submit`);
}
