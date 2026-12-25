import { auth } from "@/lib/auth";
import { getPrisma } from "@/lib/db/prisma";

export default async function InvestorCommitmentsPage() {
  const session = await auth();

  if (!session || session.role !== "INVESTOR") {
    return <div className="p-8 text-white">Investor access required.</div>;
  }

  const prisma = await getPrisma();

  const investor = await prisma.investor.findFirst({
    where: { userId: session.userId },
    select: { id: true },
  });

  if (!investor) {
    return <div className="p-8 text-white">Complete investor onboarding to access commitments.</div>;
  }

  const onboarding = await prisma.investorOnboarding.findFirst({
    where: { investorId: investor.id },
    orderBy: { createdAt: "desc" },
    select: { status: true },
  });

  if (onboarding?.status !== "APPROVED") {
    return <div className="p-8 text-white">Your investor account must be approved before commitments are available.</div>;
  }

  const commitments = await prisma.commitment.findMany({
    where: { investorId: investor.id },
    orderBy: { createdAt: "desc" },
  });

  const totalCommitted = commitments.reduce(
    (total, commitment) => total + commitment.amount,
    0
  );

  return (
    <div className="space-y-10 text-white">
      <div>
        <h1 className="text-4xl font-bold mb-4">Commitments</h1>
        <p className="text-slate-300 text-lg">
          Review your committed capital across deals.
        </p>
        <p className="text-2xl font-semibold mt-4">
          Total committed: ${totalCommitted.toLocaleString()}
        </p>
      </div>

      {commitments.length === 0 ? (
        <p className="text-slate-400">No commitments found.</p>
      ) : (
        <div className="space-y-6">
          {commitments.map((commitment) => (
            <div
              key={commitment.id}
              className="bg-slate-800/60 p-6 rounded-xl border border-slate-700"
            >
              <h2 className="text-xl font-semibold">
                Commitment #{commitment.id}
              </h2>
              <p className="text-slate-300 mt-2">
                <strong>Amount:</strong>{" "}
                ${commitment.amount.toLocaleString()}
              </p>
              <p className="text-slate-300">
                <strong>Status:</strong> {commitment.status}
              </p>
              <p className="text-slate-400 text-sm">
                Recorded: {commitment.createdAt.toLocaleDateString()}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
