import { NextRequest, NextResponse } from "next/server";
import { getFilteredLeads } from "@/lib/db/leads";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);

    const filters = {
      status: searchParams.get("status") || undefined,
    };

    const leads = await getFilteredLeads(filters);

    return NextResponse.json(
      { success: true, data: leads },
      {
        status: 200,
        headers: { "Cache-Control": "private, no-store" },
      }
    );
  } catch (error) {
    console.error("LEADS FILTER ERROR:", error);

    return NextResponse.json(
      { success: false, error: "Unable to retrieve leads" },
      { status: 500 }
    );
  }
}

export async function POST() {
  return NextResponse.json(
    { success: false, error: "Use /api/leads/import for CSV uploads" },
    { status: 405 }
  );
}
