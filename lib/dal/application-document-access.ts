import "server-only";

import { auth } from "@/lib/auth";
import { getPrisma } from "@/lib/db/prisma";

export class ApplicationAccessError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApplicationAccessError";
    this.status = status;
  }
}

export async function requireApplicationDocumentAccess(
  applicationId: string,
  options: { borrowerOnly?: boolean } = {}
) {
  const session = await auth();

  if (!session) {
    throw new ApplicationAccessError("Unauthorized", 401);
  }

  const prisma = await getPrisma();

  const application = await prisma.application.findUnique({
    where: { id: applicationId },
    select: {
      id: true,
      borrowerId: true,
      loanOfficerId: true,
    },
  });

  if (!application) {
    throw new ApplicationAccessError("Application not found", 404);
  }

  if (session.role === "BORROWER") {
    if (!session.borrowerId || application.borrowerId !== session.borrowerId) {
      throw new ApplicationAccessError("Forbidden", 403);
    }

    return { prisma, session, application };
  }

  if (options.borrowerOnly) {
    throw new ApplicationAccessError("Forbidden", 403);
  }

  if (session.role === "LOAN_OFFICER") {
    const officer = await prisma.loanOfficer.findUnique({
      where: { userId: session.userId },
      select: { id: true },
    });

    if (!officer || application.loanOfficerId !== officer.id) {
      throw new ApplicationAccessError("Forbidden", 403);
    }

    return { prisma, session, application };
  }

  if (session.role === "ADMIN" || session.role === "UNDERWRITER" || session.role === "OWNER") {
    return { prisma, session, application };
  }

  throw new ApplicationAccessError("Forbidden", 403);
}

export function applicationAccessErrorResponse(error: unknown) {
  if (error instanceof ApplicationAccessError) {
    return {
      error: error.message,
      status: error.status,
    };
  }

  console.error("Application document access error:", error);

  return {
    error: "Internal Server Error",
    status: 500,
  };
}