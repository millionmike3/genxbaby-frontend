
import { Prisma } from "@prisma/client";
import { getPrisma } from "../db/prisma";

const LEAD_STATUSES = [
  "NEW",
  "QUALIFYING",
  "QUALIFIED",
  "ASSIGNED",
  "CONTACTED",
  "ENGAGED",
  "APPLICATION_STARTED",
  "CONVERTED",
  "DISQUALIFIED",
  "CLOSED",
] as const;

type LeadStatus = (typeof LEAD_STATUSES)[number];

export interface LeadFilters {
  status?: string;
  hardshipBand?: string;
  investorPotentialBand?: string;
  impulsivityBand?: string;
}

const LEAD_INSERT_BATCH_SIZE = 500;

export async function getLeadById(id: string) {
  const prisma = await getPrisma();

  return prisma.lead.findUnique({
    where: { id },
  });
}

export async function updateLead(
  id: string,
  data: Prisma.LeadUpdateInput
) {
  const prisma = await getPrisma();

  return prisma.lead.update({
    where: { id },
    data,
  });
}

export async function updateLeadScores(
  id: string,
  scores: Prisma.InputJsonValue
) {
  const prisma = await getPrisma();

  return prisma.lead.update({
    where: { id },
    data: { scores },
  });
}

export async function createLead(
  data: Prisma.LeadUncheckedCreateInput
) {
  const prisma = await getPrisma();

  return prisma.lead.create({
    data,
  });
}

/**
 * Existing atomic create operation.
 * Preserved for existing callers.
 */
export async function createLeads(
  data: Prisma.LeadUncheckedCreateInput[]
) {
  if (data.length === 0) {
    return [];
  }

  const prisma = await getPrisma();

  return prisma.$transaction(
    data.map((lead) =>
      prisma.lead.create({ data: lead })
    )
  );
}

/**
 * Imports large lead collections in batches.
 * All batches run inside one transaction:
 * if any batch fails, the entire import rolls back.
 */
export async function createLeadsInBatches(
  data: Prisma.LeadUncheckedCreateInput[]
): Promise<number> {
  if (data.length === 0) {
    return 0;
  }

  const prisma = await getPrisma();

  return prisma.$transaction(
    async (transaction) => {
      let importedCount = 0;

      for (
        let offset = 0;
        offset < data.length;
        offset += LEAD_INSERT_BATCH_SIZE
      ) {
        const batch = data.slice(
          offset,
          offset + LEAD_INSERT_BATCH_SIZE
        );

        const result = await transaction.lead.createMany({
          data: batch,
        });

        importedCount += result.count;
      }

      return importedCount;
    },
    {
      maxWait: 10000,
      timeout: 120000,
    }
  );
}

export async function getFilteredLeads(
  filters: LeadFilters = {}
) {
  const prisma = await getPrisma();

  const AND: Prisma.LeadWhereInput[] = [];

  if (filters.status) {
    if (!LEAD_STATUSES.includes(filters.status as LeadStatus)) {
      throw new Error("Invalid lead status");
    }

    AND.push({
      status: filters.status as LeadStatus,
    });
  }

  const scoreFilters = [
    ["hardshipBand", filters.hardshipBand],
    ["investorPotentialBand", filters.investorPotentialBand],
    ["impulsivityBand", filters.impulsivityBand],
  ] as const;

  for (const [field, value] of scoreFilters) {
    if (value) {
      AND.push({
        scores: {
          path: [field],
          equals: value,
        },
      });
    }
  }

  return prisma.lead.findMany({
    where: AND.length > 0 ? { AND } : {},
    orderBy: {
      createdAt: "desc",
    },
  });
}
