import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getPrisma } from "@/lib/db/prisma";
import {
  requireApplicationDocumentAccess,
  applicationAccessErrorResponse,
} from "@/lib/dal/application-document-access";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(
  _request: Request,
  { params }: RouteContext
) {
  try {
    const session = await auth();

    if (!session) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { id } = await params;

    if (!id) {
      return NextResponse.json(
        { success: false, error: "Missing disclosure ID" },
        { status: 400 }
      );
    }

    const prisma = getPrisma();

    const disclosure = await prisma.disclosure.findUnique({
      where: { id },
      select: {
        id: true,
        applicationId: true,
        type: true,
        title: true,
        url: true,
        createdAt: true,
      },
    });

    if (!disclosure) {
      return NextResponse.json(
        { success: false, error: "Disclosure not found" },
        { status: 404 }
      );
    }

    await requireApplicationDocumentAccess(disclosure.applicationId);

    return NextResponse.json({ success: true, data: disclosure });
  } catch (error) {
    const result = applicationAccessErrorResponse(error);

    return NextResponse.json(
      { success: false, error: result.error },
      { status: result.status }
    );
  }
}
