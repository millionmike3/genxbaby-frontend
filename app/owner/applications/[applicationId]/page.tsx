import { requireRole } from "@/lib/auth";
import { getPrisma } from "@/lib/db/prisma";
import Link from "next/link";
import OwnerActions from "./OwnerActions";
import OwnerDocumentReview from "./OwnerDocumentReview";

export const dynamic = "force-dynamic";

export default async function ApplicationPage({
  params,
}: {
  params: Promise<{ applicationId: string }>;
}) {
  await requireRole(["OWNER"]);

  const { applicationId } = await params;
  const prisma = getPrisma();

  const application = await prisma.application.findUnique({
    where: { id: applicationId },
    include: {
      borrower: true,
      documents: true,
      disclosures: true,
      underwriting: true,
      timelineEvents: {
        orderBy: { createdAt: "desc" },
      },
      aiScoring: true,
    },
  });

  if (!application) {
    return (
      <div className="p-8 text-white">
        <h1 className="text-2xl font-bold mb-4">Application Not Found</h1>
        <Link href="/owner/applications" className="text-[#4EE38A] underline">
          Back to Applications
        </Link>
      </div>
    );
  }

  const aiScore = application.aiScoring[0]?.score;

  return (
    <div className="p-8 space-y-8 text-white">
      <div>
        <Link
          href="/owner/applications"
          className="text-[#4EE38A] hover:underline"
        >
          ← Back to Applications
        </Link>
        <h1 className="text-3xl font-bold text-[#4EE38A] mt-4">
          Application {application.id}
        </h1>
      </div>

      <section className="border border-slate-800 bg-slate-900 rounded-lg p-6 space-y-2">
        <h2 className="text-xl font-semibold">Borrower Information</h2>
        <p>
          Name: {application.borrower
            ? `${application.borrower.firstName} ${application.borrower.lastName}`
            : "Not available"}
        </p>
        <p>Email: {application.borrower?.email ?? "Not available"}</p>
      </section>

      <section className="border border-slate-800 bg-slate-900 rounded-lg p-6 space-y-2">
        <h2 className="text-xl font-semibold">Application Status</h2>
        <p>Status: {application.status}</p>
        <p>Milestone: {application.milestone}</p>
        <p>
          Updated: {application.updatedAt
            ? new Date(application.updatedAt).toLocaleString()
            : "Not available"}
        </p>
        <p>Property: {application.propertyAddress ?? "Not provided"}</p>
        <p>Loan Amount: {application.loanAmount ?? "Not provided"}</p>
      </section>

      <section className="border border-slate-800 bg-slate-900 rounded-lg p-6 space-y-2">
        <h2 className="text-xl font-semibold">AI Scoring</h2>
        <p>Score: {aiScore ?? "N/A"}</p>
      </section>

      <section className="border border-slate-800 bg-slate-900 rounded-lg p-6 space-y-2">
        <h2 className="text-xl font-semibold">Underwriting</h2>
        {application.underwriting ? (
          <>
            <p>Decision: {application.underwriting.decision ?? "Pending"}</p>
            <p>Status: {application.underwriting.status}</p>
            <p>Notes: {application.underwriting.notes ?? "None"}</p>
          </>
        ) : (
          <p>No underwriting case yet.</p>
        )}
      </section>

      <section className="border border-slate-800 bg-slate-900 rounded-lg p-6 space-y-2">
        <h2 className="text-xl font-semibold">Documents</h2>
        {application.documents.length === 0 ? (
          <p>No documents uploaded.</p>
        ) : (
          <ul className="list-disc ml-6 space-y-2">
            {application.documents.map((doc) => (
              <li key={doc.id}>
                {doc.type}
                {" — "}
                <a
                  href={doc.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#4EE38A] underline"
                >
                  View document
                </a>
              </li>
            ))}
          </ul>
        )}
      </section>

<OwnerDocumentReview applicationId={application.id} />

      <section className="border border-slate-800 bg-slate-900 rounded-lg p-6 space-y-3">
        <h2 className="text-xl font-semibold">Application Timeline</h2>
        {application.timelineEvents.length === 0 ? (
          <p>No timeline events recorded.</p>
        ) : (
          <ul className="space-y-3">
            {application.timelineEvents.map((event) => (
              <li key={event.id} className="border-b border-slate-800 pb-3">
                <p className="font-medium">{event.type}</p>
                <p className="text-slate-300">{event.message ?? ""}</p>
                <p className="text-xs text-slate-500">
                  {new Date(event.createdAt).toLocaleString()}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <OwnerActions applicationId={application.id} />
    </div>
  );
}
