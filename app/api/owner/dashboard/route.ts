import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getPrisma } from "@/lib/prisma";

export async function GET() {
  const session = await auth();

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (session.role !== "OWNER" || !session.ownerId) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const prisma = getPrisma();

  const owner = await prisma.owner.findUnique({
    where: { id: session.ownerId },
  });

  if (!owner) {
    return NextResponse.json({ error: "Owner record not found" }, { status: 404 });
  }

  const [properties, mortgageAssets] = await Promise.all([
    prisma.property.findMany({
      where: { ownerId: owner.id },
      include: {
        tenants: true,
        payments: true,
        maintenance: true,
      },
    }),
    prisma.mortgageAsset.findMany({
      where: { ownerId: owner.id },
      include: {
        borrower: true,
        performance: true,
        payments: {
          orderBy: { date: "desc" },
          take: 5,
        },
      },
    }),
  ]);

  return NextResponse.json({
    success: true,
    owner,
    properties,
    mortgageAssets,
  });
}
