import { getPrisma } from "@/lib/db/prisma";
import { getSession } from "@/lib/session";
import Link from "next/link";

export const dynamic = "force-dynamic";

const ALLOWED_DOCUMENT_TYPES = new Set([
  "identity",
  "income",
  "paystub",
  "w2",
  "tax_return",
  "bank_statement",
  "asset",
  "insurance",
  "purchase_contract",
  "other",
]);

export default async function BorrowerConditionsPage() {
  const session = await getSession();

  if (!session || session.role !== "BORROWER" || !session.borrowerId) {
    return (
      <main className="min-h-screen bg-slate-950 text-white p-6">
        <h1 className="text-xl font-semibold">Please sign in as a borrower.</h1>
      </main>
    );
  }

  const prisma = await getPrisma();

  const borrower = await prisma.borrower.findUnique({
    where: { id: session.borrowerId },
    include: {
      applications: {
        orderBy: { createdAt: "desc" },
        include: {
          documentRequirements: {
            orderBy: { createdAt: "desc" },
          },
        },
      },
    },
  });

  const application = borrower?.applications[0];

  if (!application) {
    return (
      <main className="min-h-screen bg-slate-950 text-white p-6">
        <h1 className="text-xl font-semibold">No active application found</h1>
      </main>
    );
  }

  const conditions = application.documentRequirements;

  return (
    <main className="min-h-screen bg-slate-950 text-white p-6 space-y-8">
      <header>
        <h1 className="text-3xl font-bold text-[#3CF46B] mb-2">
          Your Conditions
        </h1>
        <p className="text-sm text-slate-400">
          Review outstanding document requirements and upload the requested
          documents for review.
        </p>
      </header>

      <section className="bg-neutral-900 border border-neutral-700 rounded-xl p-6 space-y-6">
        <h2 className="text-xl font-semibold">Document Requirements</h2>

        {conditions.length === 0 ? (
          <p className="text-slate-400 text-sm">
            You have no document requirements at this time.
          </p>
        ) : (
          <div className="space-y-5">
            {conditions.map((condition) => {
              const documentType = ALLOWED_DOCUMENT_TYPES.has(condition.type)
                ? condition.type
                : "other";

              return (
                <div
                  key={condition.id}
                  className="border border-neutral-800 rounded-lg p-4 space-y-3 bg-neutral-800/40"
                >
                  <div className="flex flex-wrap justify-between gap-2">
                    <p className="text-slate-100 text-sm font-semibold">
                      {condition.label}
                    </p>
                    <span
                      className={
                        condition.satisfied
                          ? "text-[#3CF46B] font-semibold"
                          : "text-yellow-400 font-semibold"
                      }
                    >
                      {condition.satisfied ? "Satisfied" : "Outstanding"}
                    </span>
                  </div>

                  {condition.reason && (
                    <p className="text-slate-400 text-xs">
                      {condition.reason}
                    </p>
                  )}

                  {!condition.satisfied && (
                    <form
                      action="/api/documents/upload/general"
                      method="POST"
                      encType="multipart/form-data"
                      className="space-y-3"
                    >
                      <input
                        type="hidden"
                        name="applicationId"
                        value={application.id}
                      />
                      <input
                        type="hidden"
                        name="documentType"
                        value={documentType}
                      />

                      <label className="block text-sm text-slate-400">
                        Upload requested document
                        <input
                          type="file"
                          name="file"
                          accept=".pdf,.jpg,.jpeg,.png"
                          required
                          className="block mt-2 w-full bg-slate-800 text-white px-3 py-2 rounded-md"
                        />
                      </label>

                      <button
                        type="submit"
                        className="px-4 py-2 bg-[#3CF46B] text-black rounded-md font-semibold hover:bg-[#32d05f] transition"
                      >
                        Upload for Review
                      </button>
                    </form>
                  )}

                  {condition.satisfied && (
                    <p className="text-slate-400 text-xs">
                      This requirement has been marked satisfied.
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      <Link
        href="/borrower"
        className="inline-block px-4 py-2 bg-neutral-700 rounded-md text-sm hover:bg-neutral-600 transition"
      >
        Back to Dashboard
      </Link>
    </main>
  );
}
