// lib/dal/pricing.ts
import { getPrisma } from "@/lib/db/prisma";

export async function getPricing(applicationId: string) {
  const prisma = await getPrisma();

  return prisma.pricingResult.findMany({
    where: { applicationId },
    orderBy: { createdAt: "desc" },
  });
}

export const PricingDAL = {
  async getByApplication(applicationId: string) {
    const prisma = await getPrisma();

    return prisma.pricingResult.findFirst({
      where: { applicationId },
      orderBy: { createdAt: "desc" },
    });
  },

  async save(applicationId: string, data: any) {
    const prisma = await getPrisma();

    return prisma.pricingResult.create({
      data: {
        applicationId,
        finalRate:
          typeof data?.finalRate === "number" &&
          Number.isFinite(data.finalRate)
            ? data.finalRate
            : null,
        components: data,
      },
    });
  },

  async addTimelineEvent(applicationId: string, label: string) {
    const prisma = await getPrisma();

    return prisma.timelineEvent.create({
      data: {
        applicationId,
        type: "PRICING",
        message: label,
      },
    });
  },

  async getTimeline(applicationId: string) {
    const prisma = await getPrisma();

    return prisma.timelineEvent.findMany({
      where: {
        applicationId,
        type: "PRICING",
      },
      orderBy: {
        createdAt: "asc",
      },
    });
  },
};