import { requireRole } from "@/lib/auth";
import { getPrisma } from "@/lib/prisma";
import ClientView from "./ClientView";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function MortgageDetailPage({ params }: PageProps) {
  await requireRole(["ADMIN"]);

  const { id } = await params;
  const prisma = await getPrisma();

  const application = await prisma.application.findUnique({
    where: { id },
    include: {
      borrower: {
        select: { firstName: true, lastName: true, email: true },
      },
      underwriting: true,
      scoreRecords: {
        orderBy: { createdAt: "desc" },
        take: 1,
      },
    },
  });

  if (!application) {
    return (
      <main className="min-h-screen bg-slate-950 text-white p-10">
        <h1 className="text-2xl font-semibold">Application not found</h1>
        <p className="mt-2 text-slate-400">{id}</p>
      </main>
    );
  }

  return <ClientView application={application} />;
}
