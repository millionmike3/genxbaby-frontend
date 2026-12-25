import { auth } from "@/lib/auth";
import { getPrisma } from "@/lib/db/prisma";
import DashboardClient from "../loan-officer/dashboard/DashboardClient";

export const dynamic = "force-dynamic";

export default async function LoanOfficerPortalOverview() {
  const session = await auth();

  if (!session || session.role !== "LOAN_OFFICER") {
    return <div className="p-8 text-red-400">Unauthorized</div>;
  }

  const prisma = getPrisma();

  const officer = await prisma.loanOfficer.findUnique({
    where: { userId: session.userId },
    select: { id: true, name: true, email: true },
  });

  if (!officer) {
    return (
      <div className="p-8 text-red-400">
        Loan Officer profile not found
      </div>
    );
  }

  const applications = await prisma.application.findMany({
    where: { loanOfficerId: officer.id },
    select: {
      id: true,
      loanAmount: true,
      status: true,
      milestone: true,
      borrower: {
        select: { fullName: true, email: true },
      },
      underwriting: {
        select: { status: true },
      },
      pipelineOutput: {
        select: {
          docsRequired: true,
          docsSatisfied: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  const loans = applications.map((app) => ({
    id: app.id,
    borrowerName: app.borrower?.fullName ?? "Unknown",
    borrowerEmail: app.borrower?.email ?? "Unknown",
    loanAmount: app.loanAmount == null ? null : Number(app.loanAmount),
    status: app.status,
    milestone: app.milestone,
    docsRequired: app.pipelineOutput?.docsRequired ?? 0,
    docsSatisfied: app.pipelineOutput?.docsSatisfied ?? 0,
    uwStatus: app.underwriting?.status ?? null,
  }));

  return (
    <DashboardClient
      initialOfficer={{
        id: officer.id,
        fullName: officer.name,
        email: officer.email,
        loans,
      }}
    />
  );
}
