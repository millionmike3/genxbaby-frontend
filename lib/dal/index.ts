import { getPrisma } from "@/lib/db/prisma";

function parseUserId(id: string): number | null {
  const value = Number(id);
  return Number.isSafeInteger(value) && value > 0 ? value : null;
}

export const DAL = {
  User: {
    Basic: {
      getById(id: string) {
        const userId = parseUserId(id);
        if (userId === null) return Promise.resolve(null);

        return getPrisma().user.findUnique({
          where: { id: userId },
          select: {
            id: true,
            email: true,
            username: true,
            phone: true,
            role: true,
            walletAddress: true,
            ownerId: true,
            xp: true,
            createdAt: true,
          },
        });
      },

      getByEmail(email: string) {
        return getPrisma().user.findUnique({
          where: { email },
          select: {
            id: true,
            email: true,
            username: true,
            phone: true,
            role: true,
            walletAddress: true,
            ownerId: true,
            xp: true,
            createdAt: true,
          },
        });
      },

      listAdmins() {
        return getPrisma().user.findMany({
          where: { role: "ADMIN" },
          select: {
            id: true,
            email: true,
            username: true,
            phone: true,
            createdAt: true,
          },
        });
      },
    },

    Scores: {
      getRiskScore(id: string) {
        const userId = parseUserId(id);
        if (userId === null) return Promise.resolve(null);

        return getPrisma().userRiskScore.findUnique({
          where: { userId },
        });
      },

      getScoreRecord(id: string) {
        const userId = parseUserId(id);
        if (userId === null) return Promise.resolve(null);

        return getPrisma().scoreRecord.findUnique({
          where: { userId },
          include: {
            application: {
              select: {
                id: true,
                status: true,
                loanAmount: true,
                behaviorScore: true,
                fraudScore: true,
                routingScore: true,
                underwritingScore: true,
                createdAt: true,
              },
            },
          },
        });
      },
    },

    Fraud: {
      getFraudProfile(id: string) {
        const userId = parseUserId(id);
        if (userId === null) return Promise.resolve([]);

        return getPrisma().fraudEvent.findMany({
          where: { userId },
          orderBy: { createdAt: "desc" },
        });
      },
    },
  },

  Borrower: {
    Basic: {
      getById(id: string) {
        return getPrisma().borrower.findUnique({
          where: { id },
          select: {
            id: true,
            firstName: true,
            middleName: true,
            lastName: true,
            fullName: true,
            email: true,
            phone: true,
            employer: true,
            userId: true,
            createdAt: true,
            updatedAt: true,
          },
        });
      },
    },

    Applications: {
      getWithApplications(id: string) {
        return getPrisma().borrower.findUnique({
          where: { id },
          select: {
            id: true,
            applications: {
              orderBy: { createdAt: "desc" },
              include: {
                underwriting: true,
                documents: true,
                disclosures: true,
                timelineEvents: true,
                milestones: true,
                ScoringResult: true,
              },
            },
          },
        });
      },
    },

    Scores: {
      getAnalytics(id: string) {
        return getPrisma().borrower.findUnique({
          where: { id },
          select: {
            id: true,
            riskScore: true,
            behaviorScore: true,
            financialScore: true,
          },
        });
      },
    },
  },

  Lead: {
    Basic: {
      getById(id: string) {
        return getPrisma().lead.findUnique({
          where: { id },
          include: { user: true },
        });
      },
    },

    Scores: {
      getScoring(id: string) {
        return getPrisma().leadScoringResult.findMany({
          where: { leadId: id },
          orderBy: { createdAt: "desc" },
        });
      },
    },

    Events: {
      getEvents(id: string) {
        return getPrisma().leadEvent.findMany({
          where: { leadId: id },
          orderBy: { timestamp: "desc" },
        });
      },
    },

    Behavior: {
      getBehaviorProfiles(id: string) {
        return getPrisma().behaviorProfile.findMany({
          where: { leadId: id },
          include: { events: true },
          orderBy: { createdAt: "desc" },
        });
      },
    },
  },

  Environment: {
    Readings: {
      getByLocation(locationId: string) {
        return getPrisma().environmentReading.findMany({
          where: { locationId },
          orderBy: { timestamp: "desc" },
        });
      },
    },
  },

  Application: {
    Full: {
      getFull(id: string) {
        return getPrisma().application.findUnique({
          where: { id },
          include: {
            borrower: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
                phone: true,
              },
            },
            underwriting: true,
            documents: true,
            disclosures: true,
            timelineEvents: true,
            timeline: true,
            milestones: true,
            ScoringResult: true,
            scoreRecords: true,
            aiScoring: true,
          },
        });
      },
    },

    Pipeline: {
      getPipeline(id: string) {
        return getPrisma().application.findUnique({
          where: { id },
          include: {
            underwriting: true,
            timelineEvents: true,
            milestones: true,
            scoringPipelines: true,
            pipelineOutput: true,
          },
        });
      },
    },

    Timeline: {
      getTimeline(id: string) {
        return getPrisma().application.findUnique({
          where: { id },
          include: {
            timeline: { orderBy: { createdAt: "asc" } },
            timelineEvents: { orderBy: { createdAt: "asc" } },
            milestones: { orderBy: { createdAt: "asc" } },
          },
        });
      },
    },

    Servicing: {
      getServicing(id: string) {
        return getPrisma().application.findUnique({
          where: { id },
          include: {
            servicingRecord: {
              include: {
                events: true,
                riskSignals: true,
                eventScore: true,
              },
            },
            loanServicingEvents: true,
            servicingEventScore: true,
            servicingRiskSignal: true,
          },
        });
      },
    },
  },

  Banking: {
    Check: {
      getByCheckNumber(checkNumber: string) {
        return getPrisma().check.findFirst({
          where: { checkNumber },
          include: {
            signer: true,
            bankProfile: true,
            fraudFlags: true,
            sar: true,
          },
        });
      },
    },

    Signer: {
      getById(id: string) {
        return getPrisma().signer.findUnique({
          where: { id },
          include: { checks: true },
        });
      },
    },
  },
};
