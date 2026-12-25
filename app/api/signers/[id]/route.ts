import { NextRequest, NextResponse } from "next/server";
import { DAL } from "@/lib/dal";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const signer = await DAL.Banking.Signer.getById(id);

    if (!signer) {
      return NextResponse.json(
        { success: false, error: "Signer not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: signer });
  } catch (error) {
    console.error("Signer Lookup Error:", error);
    return NextResponse.json(
      { success: false, error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
