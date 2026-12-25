import { getPrisma } from "@/lib/db/prisma";

function mapDecision(decision: string) {
  switch (decision.toLowerCase()) {
    case "approve":
    case "approved":
      return { decision: "APPROVE", status: "APPROVED" };

    case "deny":
    case "decline":
    case "declined":
      return { decision: "DECLINE", status: "DECLINED" };

    default:
      return { decision: "REFER", status: "REFER" };
  }
}

function mapUnderwritingData(data: any) {
  const mapped = mapDecision(String(data.decision ?? "Refer"));

  return {
    llpa: data.llpa ?? null,
    decision: mapped.decision,
    status: mapped.status,
    reasons: {
      riskFactors: data.riskFactors ?? [],
      rationale: data.rationale ?? [],
    },
  };
}

export async function getUnderwriting(applicationId: string) {
  const prisma = await getPrisma();

  return prisma.underwritingCase.findMany({
    where: { applicationId },
    orderBy: { createdAt: "desc" },
  });
}

export const UnderwritingDAL = {
  async getByApplication(applicationId: string) {
    const prisma = await getPrisma();

    return prisma.underwritingCase.findUnique({
      where: { applicationId },
    });
  },

  async save(applicationId: string, data: any) {
    const prisma = await getPrisma();
    const mappedData = mapUnderwritingData(data);

    return prisma.underwritingCase.upsert({
      where: { applicationId },
      update: mappedData,
      create: {
        applicationId,
        ...mappedData,
      },
    });
  },

  async addTimelineEvent(applicationId: string, label: string) {
    const prisma = await getPrisma();

    return prisma.underwritingEvent.create({
      data: {
        eventType: label,
        underwritingCase: {
          connect: { applicationId },
        },
      },
    });
  },

  async getTimeline(applicationId: string) {
    const prisma = await getPrisma();

    return prisma.underwritingEvent.findMany({
      where: {
        underwritingCase: {
          is: { applicationId },
        },
      },
      orderBy: { createdAt: "asc" },
    });
  },
};
