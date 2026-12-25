import { getPrisma } from "@/lib/db/prisma";

export const UserDAL = {
  getUserById: async (userId: number) => {
    const prisma = await getPrisma();
    return prisma.user.findUnique({ where: { id: userId } });
  },

  getUserWithProfile: async (userId: number) => {
    const prisma = await getPrisma();

    const [user, borrower] = await Promise.all([
      prisma.user.findUnique({
        where: { id: userId },
        include: {
          owner: true,
          brokerProfile: true,
          investors: true,
          leads: true,
        },
      }),
      prisma.borrower.findUnique({ where: { userId } }),
    ]);

    return user ? { ...user, borrower } : null;
  },

  getUserWithScores: async (userId: number) => {
    const prisma = await getPrisma();

    return prisma.user.findUnique({
      where: { id: userId },
      include: {
        scoreRecords: {
          orderBy: { createdAt: "desc" },
        },
      },
    });
  },

  getLatestScore: async (userId: number) => {
    const prisma = await getPrisma();

    return prisma.scoreRecord.findUnique({
      where: { userId },
    });
  },

  getUserWithApplications: async (userId: number) => {
    const prisma = await getPrisma();

    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) return null;

    const borrower = await prisma.borrower.findUnique({
      where: { userId },
      include: {
        applications: {
          orderBy: { createdAt: "desc" },
          include: {
            underwriting: true,
            documents: true,
            disclosures: true,
            timeline: {
              orderBy: { createdAt: "desc" },
            },
            scoreRecords: {
              orderBy: { createdAt: "desc" },
            },
          },
        },
      },
    });

    return { ...user, borrower };
  },

  getUserWithFraudEvents: async (userId: number) => {
    const prisma = await getPrisma();

    return prisma.user.findUnique({
      where: { id: userId },
      include: {
        fraudEvents: {
          orderBy: { createdAt: "desc" },
        },
      },
    });
  },

  getUserWithServicingSignals: async (userId: number) => {
    const prisma = await getPrisma();

    return prisma.user.findUnique({
      where: { id: userId },
      include: {
        UserRiskScore: true,
        UserRiskSignal: true,
      },
    });
  },

  getUserWithUnderwriting: async (userId: number) => {
    const prisma = await getPrisma();

    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) return null;

    const borrower = await prisma.borrower.findUnique({
      where: { userId },
      include: {
        applications: {
          include: {
            underwriting: true,
          },
        },
      },
    });

    return { ...user, borrower };
  },
};
