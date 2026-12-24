import { NextResponse } from "next/server";
import { requireAdminApiAccess } from "@/lib/admin-api-auth";
import { getPrisma } from "@/lib/db/prisma";

export async function POST(req: Request) {
  const authError = await requireAdminApiAccess();
  if (authError) return authError;

  const form = await req.formData();
  const id = String(form.get("id") ?? "").trim();

  if (!id) {
    return NextResponse.json({ error: "Missing onboarding ID" }, { status: 400 });
  }

  const prisma = await getPrisma();

  const result = await prisma.investorOnboarding.updateMany({
    where: { id, status: "PENDING" },
    data: { status: "REJECTED" },
  });

  if (result.count !== 1) {
    return NextResponse.json(
      { error: "Application not found or no longer pending" },
      { status: 409 }
    );
  }

  return NextResponse.redirect(new URL("/admin/onboarding?updated=rejected", req.url));
}
