import { getPrisma } from "@/lib/prisma";

type InvestorData = {
  name: string;
  email: string;
  phone?: string;
};

type InvestorUpdate = Partial<InvestorData>;

export class InvestorService {
  static async getById(id: string) {
    const prisma = await getPrisma();

    return prisma.investor.findUnique({
      where: { id },
      include: {
        behaviorEvents: true,
        scoringResults: true,
      },
    });
  }

  static async getAll(limit = 100) {
    const prisma = await getPrisma();

    return prisma.investor.findMany({
      take: Math.min(Math.max(limit, 1), 500),
      orderBy: { createdAt: "desc" },
      include: {
        scoringResults: true,
      },
    });
  }

  static async create(data: InvestorData) {
    const prisma = await getPrisma();

    return prisma.investor.create({
      data: {
        name: data.name,
        email: data.email,
        phone: data.phone,
      },
    });
  }

  static async update(id: string, data: InvestorUpdate) {
    const prisma = await getPrisma();

    return prisma.investor.update({
      where: { id },
      data,
    });
  }

  static async delete(id: string) {
    const prisma = await getPrisma();

    return prisma.investor.delete({
      where: { id },
    });
  }
}
