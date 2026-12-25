import { requireRole } from "@/lib/auth";
import { getPrisma } from "@/lib/db/prisma";
import { getPrivateDocumentSignedUrl } from "@/lib/storage/private-documents";
import AdminDocumentReview from "./AdminDocumentReview";

export const dynamic = "force-dynamic";

export default async function AdminDocumentsPage() {
  await requireRole(["ADMIN", "OWNER"]);

  const prisma = getPrisma();

  const records = await prisma.borrowerDocument.findMany({
    where: {
      applicationId: { not: null },
    },
    orderBy: { uploadedAt: "desc" },
    include: {
      borrower: {
        select: {
          fullName: true,
          firstName: true,
          lastName: true,
        },
      },
      application: {
        select: {
          id: true,
          status: true,
          milestone: true,
        },
      },
    },
  });

  const documents = await Promise.all(
    records.map(async (document) => ({
      id: document.id,
      applicationId: document.applicationId!,
      borrowerName:
        document.borrower.fullName ||
        [document.borrower.firstName, document.borrower.lastName]
          .filter(Boolean)
          .join(" ") ||
        "Unknown borrower",
      type: document.type,
      status: document.status,
      notes: document.notes,
      uploadedAt: document.uploadedAt.toISOString(),
      applicationStatus: document.application?.status ?? "Unknown",
      milestone: document.application?.milestone ?? "Unknown",
      fileUrl: await getPrivateDocumentSignedUrl(document.fileUrl),
    }))
  );

  return (
    <main className="min-h-screen bg-slate-950 text-white p-6 space-y-6">
      <header>
        <h1 className="text-3xl font-bold text-emerald-400">
          Document Intelligence Dashboard
        </h1>
        <p className="text-sm text-slate-400 mt-2">
          Review borrower-uploaded documents across applications.
          Record internal verification decisions and review notes.
        </p>
      </header>

      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-lg border border-slate-800 bg-slate-900 p-4">
          <p className="text-sm text-slate-400">Total Documents</p>
          <p className="text-2xl font-semibold">{documents.length}</p>
        </div>
        <div className="rounded-lg border border-slate-800 bg-slate-900 p-4">
          <p className="text-sm text-slate-400">Awaiting Review</p>
          <p className="text-2xl font-semibold text-amber-400">
            {documents.filter((d) =>
              ["uploaded", "pending"].includes(d.status.toLowerCase())
            ).length}
          </p>
        </div>
        <div className="rounded-lg border border-slate-800 bg-slate-900 p-4">
          <p className="text-sm text-slate-400">Needs Clarification</p>
          <p className="text-2xl font-semibold text-amber-400">
            {documents.filter((d) =>
              d.status.toLowerCase() === "needs_clarification"
            ).length}
          </p>
        </div>
      </section>

      <AdminDocumentReview documents={documents} />
    </main>
  );
}
