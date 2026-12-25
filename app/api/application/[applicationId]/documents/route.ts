import { NextRequest, NextResponse } from "next/server";
import { DocumentDAL } from "@/lib/dal/document";

export async function GET(request: NextRequest, { params }: { params: Promise<{ applicationId: string }> }) {
  try {
    const { applicationId } = await params;

    const docs = await DocumentDAL.getByApplication(applicationId);

    return NextResponse.json({ data: docs });
  } catch (err) {
    console.error("Documents API Error:", err);

    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
