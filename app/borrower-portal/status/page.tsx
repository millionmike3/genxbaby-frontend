import { auth } from "@/lib/auth";
import { getPrisma } from "@/lib/db/prisma";

export default async function BorrowerStatusPage() {
  const session = await auth();

  if (!session || session.role !== "BORROWER" || !session.borrowerId) {
    return <div className="p-6 text-white">Unauthorized</div>;
  }

  const prisma = await getPrisma();

  const application = await prisma.application.findFirst({
    where: { borrowerId: session.borrowerId },
    orderBy: { createdAt: "desc" },
    include: {
      underwriting: true,
      servicingRecord: true,
      timelineEvents: true,
    },
  });

  return (
    <div className="space-y-8 text-white">
      <h1 className="text-4xl font-bold">Loan Status</h1>

      {!application ? (
        <p className="text-slate-400">No loan application found.</p>
      ) : (
        <>
          <section className="bg-slate-800/60 p-6 rounded-xl border border-slate-700">
            <h2 className="text-xl font-semibold mb-2">Application Status</h2>
            <p className="text-2xl font-bold">{application.status}</p>
            <p className="text-sm text-slate-400 mt-2">
              Current milestone: {application.milestone}
            </p>
          </section>

          <section className="bg-slate-800/60 p-6 rounded-xl border border-slate-700">
            <h2 className="text-xl font-semibold mb-2">Underwriting</h2>
            <p className="text-slate-300">
              Status:{" "}
              {application.underwriting?.status ??
                application.underwritingStatus ??
                "Pending"}
            </p>
            <p className="text-slate-300 mt-2">
              Decision: {application.underwriting?.decision ?? "Pending"}
            </p>
          </section>

          <section className="bg-slate-800/60 p-6 rounded-xl border border-slate-700">
            <h2 className="text-xl font-semibold mb-2">Servicing</h2>
            {application.servicingRecord ? (
              <>
                <p className="text-slate-300">
                  Status: {application.servicingRecord.status}
                </p>
                <p className="text-slate-300 mt-2">
                  Next Payment Due:{" "}
                  {application.servicingRecord.nextPaymentDue
                    ?.toLocaleDateString() ?? "Not scheduled"}
                </p>
              </>
            ) : (
              <p className="text-slate-400">
                No servicing record is currently associated with this
                application.
              </p>
            )}
          </section>

          <section className="bg-slate-800/60 p-6 rounded-xl border border-slate-700">
            <h2 className="text-xl font-semibold mb-4">Recent Activity</h2>
            {application.timelineEvents.length === 0 ? (
              <p className="text-slate-400">No activity recorded.</p>
            ) : (
              <div className="space-y-3">
                {[...application.timelineEvents]
                  .sort(
                    (a, b) =>
                      b.createdAt.getTime() - a.createdAt.getTime()
                  )
                  .map((event) => (
                    <div
                      key={event.id}
                      className="border-b border-slate-700 pb-3"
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