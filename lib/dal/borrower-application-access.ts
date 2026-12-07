import "server-only";

import { auth } from "@/lib/auth";
import { getPrisma } from "@/lib/db/prisma";

export async function requireBorrowerApplicationAccess(
  applicationId: string
) {
  const session = await auth();

  if (
    !session ||
    session.role !== "BORROWER" ||
    !session.borrowerId
  ) {
    throw new Error("Unauthorized");
  }

  const prisma = await getPrisma();

  const application = await prisma.application.findFirst({
    where: {
      id: applicationId,
      borrowerId: session.borrowerId,
    },
    select: {
      borrowerId: true,
    },
  });

  if (!application?.borrowerId) {
    throw new Error("Application not found");
  }

  return {
    prisma,
    borrowerId: application.borrowerId,
  };
}