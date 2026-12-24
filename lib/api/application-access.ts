import "server-only";

import { getPrisma } from "@/lib/db/prisma";
import type { AppSession } from "@/lib/session";
import type { Prisma } from "@prisma/client";

export async function getAccessibleApplication(
  applicationId: string,
  session: AppSession
) {
  const where: Prisma.ApplicationWhereInput = { id: applicationId };

  switch (session.role) {
    case "ADMIN":
      break;

    case "OWNER":
      if (!session.ownerId) return null;
      where.ownerId = session.ownerId;
      break;

    case "BORROWER":
      if (!session.borrowerId) return null;
      where.borrowerId = session.borrowerId;
      break;

    case "UNDERWRITER":
      where.underwriterId = session.userId;
      break;

    default:
      return null;
  }

  const prisma = await getPrisma();

  return prisma.application.findFirst({
    where,
    select: {
      id: true,
      ownerId: true,
      borrowerId: true,
      underwriterId: true,
    },
  });
}
