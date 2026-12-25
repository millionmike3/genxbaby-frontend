import { getPrisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function AdminFundingPage() {
  const prisma = await getPrisma();

  const requests = await prisma.fundingRequest.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      investor: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  });

  const pending = requests.filter((request) => request.status === "PENDING");
  const totalRequested = pending.reduce((sum, request) => sum + request.amount, 0);

  return (
    <main className="min-h-screen bg-slate-950 text-white p-6 space-y-8">
      <header>
        <h1 className="text-3xl font-bold text-emerald-400">
          Investor Funding Requests
        </h1>
        <p className="text-sm text-slate-400 mt-2">
          Capital contribution and withdrawal requests submitted by investors.
          This is separate from mortgage loan funding and disbursement.
        </p>
      </header>

      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="border border-slate-800 rounded-lg p-4">
          <p className="text-sm text-slate-400">Total Requests</p>
          <p className="text-2xl font-semibold">{requests.length}</p>
        </div>
        <div className="border border-slate-800 rounded-lg p-4">
          <p className="text-sm text-slate-400">Pending Requests</p>
          <p className="text-2xl font-semibold">{pending.length}</p>
        </div>
        <div className="border border-slate-800 rounded-lg p-4">
          <p className="text-sm text-slate-400">Pending Amount Requested</p>
          <p className="text-2xl font-semibold">
            ${totalRequested.toLocaleString(undefined, { maximumFractionDigits: 2 })}
          </p>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold">Capital Requests</h2>

        {requests.length === 0 ? (
          <p className="text-sm text-slate-400">No investor funding requests found.</p>
        ) : (
          requests.map((request) => (
            <article
              key={request.id}
              className="bg-slate-900 p-5 rounded-xl border border-slate-800"
            >
              <div className="flex flex-wrap justify-between gap-4">
                <div>
                  <h3 className="font-semibold">
                    {request.investor?.name ?? "Investor"}
                  </h3>
                  <p className="text-xs text-slate-500 font-mono">
                    Request: {request.id}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-semibold">
                    ${request.amount.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                  </p>
                  <p className="text-sm text-slate-400">{request.type}</p>
                </div>
              </div>
              <div className="flex flex-wrap justify-between gap-2 mt-4 text-sm">
                <span>Status: {request.status}</span>
                <span className="text-slate-500">
                  {new Date(request.createdAt).toLocaleString()}
                </span>
              </div>
            </article>
          ))
        )}
      </section>
    </main>
  );
}
