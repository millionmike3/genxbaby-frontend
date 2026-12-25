import { auth } from "@/lib/auth";
import { getPrisma } from "@/lib/prisma";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function InvestorPositionsPage() {
  const session = await auth();

  if (!session || session.role !== "INVESTOR" || !session.userId) {
    redirect("/login");
  }

  const prisma = await getPrisma();
  const positions = await prisma.position.findMany({
    where: { investorId: session.userId },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      note: true,
      amount: true,
      yield: true,
      createdAt: true,
    },
  });

  const totalPrincipal = positions.reduce(
    (sum, position) => sum + position.amount,
    0
  );

  return (
    <main className="space-y-8 p-8 text-white">
      <header>
        <h1 className="text-4xl font-bold">Positions</h1>
        <p className="mt-2 text-slate-300">
          Review positions recorded for your investor account.
        </p>
      </header>

      <section className="rounded-xl border border-slate-700 bg-slate-800/60 p-6">
        <p className="text-sm text-slate-400">Recorded position principal</p>
        <p className="mt-2 text-3xl font-semibold">
          {totalPrincipal.toLocaleString("en-US", {
            style: "currency",
            currency: "USD",
          })}
        </p>
        <p className="mt-1 text-sm text-slate-400">
          {positions.length} recorded position{positions.length === 1 ? "" : "s"}
        </p>
      </section>

      {positions.length === 0 ? (
        <p className="text-slate-400">No positions have been recorded.</p>
      ) : (
        <section className="space-y-4">
          {positions.map((position) => (
            <article
              key={position.id}
              className="rounded-xl border border-slate-700 bg-slate-800/60 p-6"
            >
              <h2 className="text-lg font-semibold">
                {position.note || "Investment position"}
              </h2>
              <div className="mt-3 grid gap-3 sm:grid-cols-3">
                <div>
                  <p className="text-sm text-slate-400">Principal</p>
                  <p className="font-semibold">
                    {position.amount.toLocaleString("en-US", {
                      style: "currency",
                      currency: "USD",
                    })}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-slate-400">Recorded yield</p>
                  <p className="font-semibold">{position.yield || "Not recorded"}</p>
                </div>
                <div>
                  <p className="text-sm text-slate-400">Created</p>
                  <p className="font-semibold">
                    {position.createdAt.toLocaleDateString()}
                  </p>
                </div>
              </div>
            </article>
          ))}
        </section>
      )}
    </main>
  );
}
