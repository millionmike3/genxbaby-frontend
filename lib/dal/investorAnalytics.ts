import { getPrisma } from "@/lib/prisma";

export const InvestorAnalyticsDAL = {
  async getPortfolio(investorId: string) {
    const prisma = await getPrisma();

    const [investments, commitments, fundingRequests] = await Promise.all([
      prisma.investment.findMany({
        where: { investorId },
        orderBy: { createdAt: "desc" },
        include: { deal: { select: { id: true, name: true } } },
      }),
      prisma.commitment.findMany({
        where: { investorId },
        orderBy: { createdAt: "desc" },
      }),
      prisma.fundingRequest.findMany({
        where: { investorId },
        orderBy: { createdAt: "desc" },
      }),
    ]);

    return {
      investments,
      commitments,
      fundingRequests,
      totalInvested: investments.reduce((sum, item) => sum + item.amount, 0),
      totalCommitted: commitments.reduce((sum, item) => sum + item.amount, 0),
    };
  },
};
