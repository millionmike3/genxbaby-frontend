import { NextRequest, NextResponse } from "next/server";

import { computeSystemHealth } from "@/lib/engines/health";

export async function GET(request: NextRequest) {
  const data = await computeSystemHealth();
  return NextResponse.json({ data });
}
