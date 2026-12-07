import { auth } from "@/lib/auth";
import { getPrisma } from "@/lib/db/prisma";

export default async function BorrowerApplicationPage() {
  const session = await auth();

  if (!session || session.role !== "BORROWER" || !session.borrowerId) {
    return <div className="p-6 text-white">Unauthorized</div>;
  }

  const prisma = await getPrisma();

  const application = await prisma.application.findFirst({
    where: { borrowerId: session.borrowerId },
    orderBy: { createdAt: "desc" },
    include: {
      timelineEvents: true,
      underwriting: true,
      documentRequirements: true,
    },
  });

  return (
    <div className="space-y-8 text-white">
      <h1 className="text-4xl font-bold">Loan Application</h1>

      {!application ? (
        <p className="text-slate-400">No application found.</p>
      ) : (
        <>
          <section className="bg-slate-800/60 p-6 rounded-xl border border-slate-700 space-y-4">
            <p>
              <strong>Loan Amount:</strong>{" "}
              {application.loanAmount != null
                ? `$${application.loanAmount.toLocaleString()}`
                : "Not provided"}
            </p>
            <p>
              <strong>Purpose:</strong>{" "}
              {application.loanPurpose ?? "Not provided"}
            </p>
            <p>
              <strong>Loan Type:</strong>{" "}
              {application.loanType ?? "Not provided"}
            </p>
            <p>
              <strong>Status:</strong> {application.status}
            </p>
            <p>
              <strong>Property:</strong>{" "}
              {application.propertyAddress ?? "Not provided"}
            </p>
            <p>
              <strong>Underwriting:</strong>{" "}
              {application.underwriting?.status ??
                application.underwritingStatus ??
                "Pending"}
            </p>
          </section>

          <section className="bg-slate-800/60 p-6 rounded-xl border border-slate-700">
            <h2 className="text-xl font-semibold mb-4">
              Document Requirements
            </h2>

            {application.documentRequirements.length === 0 ? (
              <p className="text-slate-400">
                No document requirements have been recorded.
              </p>
            ) : (
              <ul className="space-y-3">
                {application.documentRequirements.map((requirement) => (
                  <li
                    key={requirement.id}
                    className="flex flex-wrap justify-between gap-2 border-b border-slate-700 pb-3"
                  >
                    <span>{requirement.label}</span>
                    <span
                      className={
                        requirement.satisfied
                          ? "text-emerald-400"
                          : "text-amber-300"
                      }
                    >
                      {requirement.satisfied ? "Satisfied" : "Outstanding"}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="bg-slate-800/60 p-6 rounded-xl border border-slate-700">
            <h2 className="text-xl font-semibold mb-4">Application Timeline</h2>

            {application.timelineEvents.length === 0 ? (
              <p className="text-slate-400">No timeline events recorded.</p>
            ) : (
              <div className="space-y-3">
                {[...application.timelineEvents]
                  .sort(
                    (a, b) =>
                      a.createdAt.getTime() - b.createdAt.getTime()
                  )
                  .map((event) => (
                    <div
                      key={event.id}
                      className="border-l-2 border-slate-600 pl-4"
                    >
                      <p className="text-xs text-slate-400">
                        {event.createdAt.toLocaleString()}
                      </p>
                      <p className="font-medium">{event.type}</p>
                      {event.message && (
                        <p className="text-slate-300">{event.message}</p>
                      )}
                    </div>
                  ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}