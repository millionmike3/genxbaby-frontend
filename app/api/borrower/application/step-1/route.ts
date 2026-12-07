import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/db/prisma";
import { auth } from "@/lib/auth";

export async function POST(req: Request) {
  const session = await auth();

  if (!session || session.role !== "BORROWER" || !session.borrowerId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const data = await req.formData();
  const fullName = String(data.get("fullName") ?? "").trim();
  const phone = String(data.get("phone") ?? "").trim();

  if (!fullName || !phone) {
    return NextResponse.json(
      { error: "Full name and phone are required." },
      { status: 400 }
    );
  }

  const prisma = await getPrisma();

  const borrower = await prisma.borrower.findUnique({
    where: { id: session.borrowerId },
    select: { id: true },
  });

  if (!borrower) {
    return NextResponse.json(
      { error: "Borrower profile not found." },
      { status: 404 }
    );
  }

  await prisma.borrower.update({
    where: { id: borrower.id },
    data: {
      fullName,
      phone,
      email: session.email,
    },
  });

  return NextResponse.redirect(
    new URL("/borrower/application/step-2", req.url)
  );
}
