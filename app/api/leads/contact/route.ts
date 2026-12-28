
import { NextRequest, NextResponse } from "next/server";
import { getPrisma } from "@/lib/db/prisma";

export const dynamic = "force-dynamic";

const CHANNELS = ["phone", "sms", "email", "in_person", "other"] as const;
const OUTCOMES = [
  "no_answer",
  "left_voicemail",
  "connected",
  "follow_up_scheduled",
] as const;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    if (typeof body.leadId !== "string" || !body.leadId.trim()) {
      return NextResponse.json(
        { success: false, error: "A valid leadId is required" },
        { status: 400 }
      );
    }

    if (
      typeof body.channel !== "string" ||
      !CHANNELS.includes(body.channel as (typeof CHANNELS)[number])
    ) {
      return NextResponse.json(
        { success: false, error: "Invalid contact channel" },
        { status: 400 }
      );
    }

    if (
      typeof body.outcome !== "string" ||
      !OUTCOMES.includes(body.outcome as (typeof OUTCOMES)[number])
    ) {
      return NextResponse.json(
        { success: false, error: "Invalid contact outcome" },
        { status: 400 }
      );
    }

    const notes =
      typeof body.notes === "string" ? body.notes.trim() : "";

    if (notes.length > 4000) {
      return NextResponse.json(
        { success: false, error: "Notes cannot exceed 4,000 characters" },
        { status: 400 }
      );
    }

    const prisma = await getPrisma();
    const leadId = body.leadId.trim();

    const lead = await prisma.lead.findUnique({
      where: { id: leadId },
      select: { id: true },
    });

    if (!lead) {
      return NextResponse.json(
        { success: false, error: "Lead not found" },
        { status: 404 }
      );
    }

    const attempt = await prisma.contactAttempt.create({
      data: {
        leadId,
        channel: body.channel,
        outcome: body.outcome,
        notes: notes || null,
      },
    });

    return NextResponse.json(
      { success: true, attempt },
      {
        status: 201,
        headers: { "Cache-Control": "private, no-store" },
      }
    );
  } catch (error) {
    console.error("Lead contact logging failed:", error);

    return NextResponse.json(
      { success: false, error: "Failed to log contact attempt" },
      { status: 500 }
    );
  }
}
