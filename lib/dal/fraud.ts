import { getPrisma } from "@/lib/db/prisma";

export const FraudDAL = {
  async getByApplication(applicationId: string) {
    const prisma = await getPrisma();

    return prisma.fraudEvent.findFirst({
      where: {
        applicationId,
        eventType: "FRAUD_SCAN_RESULT",
      },
      orderBy: { createdAt: "desc" },
    });
  },

  async getLatest(applicationId: string) {
    const prisma = await getPrisma();

    return prisma.fraudEvent.findFirst({
      where: {
        applicationId,
        eventType: "FRAUD_SCAN_RESULT",
      },
      orderBy: { createdAt: "desc" },
    });
  },

  async save(applicationId: string, data: any) {
    const prisma = await getPrisma();

    return prisma.fraudEvent.create({
      data: {
        applicationId,
        eventType: "FRAUD_SCAN_RESULT",
        signal: data.signals ?? [],
        payload: data,
        metadata: {
          fraudScore: data.fraudScore ?? null,
          anomalyCount: Array.isArray(data.anomalies)
            ? data.anomalies.length
            : 0,
        },
      },
    });
  },

  async addTimelineEvent(applicationId: string, label: string) {
    const prisma = await getPrisma();

    return prisma.timelineEvent.create({
      data: {
        applicationId,
        type: "FRAUD",
        message: label,
      },
    });
  },

  async getTimeline(applicationId: string) {
    const prisma = await getPrisma();

    return prisma.timelineEvent.findMany({
      where: {
        applicationId,
        type: "FRAUD",
      },
      orderBy: { createdAt: "asc" },
    });
  },

  async logFraudEvent(
    userId: number | null | undefined,
    payload: any,
    txHash: string
  ) {
    const prisma = await getPrisma();

    return prisma.fraudEvent.create({
      data: {
        userId: userId ?? null,
        eventType: "AUDIT_ANCHOR",
        payload,
        anchorTxHash: txHash,
      },
    });
  },
};
