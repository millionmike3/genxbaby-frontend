import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ applicationId: string }>;
};

async function getUnderwriter() {
  const session = await auth();

  if (!session || session.role !== "UNDERWRITER") {
    return null;
  }

  return session;
}

async function getOrCreateCase(applicationId: string) {
  return prisma.underwritingCase.upsert({
    where: { applicationId },
    update: {},
    create: {
      applicationId,
      status: "PENDING",
    },
  });
}

export async function GET(
  _request: Request,
  { params }: RouteContext
) {
  try {
    const session = await getUnderwriter();

    if (!session) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { applicationId } = await params;

    if (!applicationId?.trim()) {
      return NextResponse.json(
        { success: false, error: "Application ID is required" },
        { status: 400 }
      );
    }

    const application = await prisma.application.findUnique({
      where: { id: applicationId },
      select: {
        id: true,
        createdAt: true,
        status: true,
        milestone: true,
        loanAmount: true,
        loanPurpose: true,
        loanType: true,
        incomeMonthly: true,
        debtsMonthly: true,
        pitiMonthly: true,
        propertyValue: true,
        totalLiens: true,
        purchasePrice: true,
        propertyAddress: true,
        propertyCity: true,
        propertyState: true,
        propertyZip: true,
        propertyCounty: true,
        propertyType: true,
        occupancy: true,
        units: true,
        behaviorScore: true,
        fraudScore: true,
        routingScore: true,
        underwritingScore: true,
        borrower: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            fullName: true,
            email: true,
            phone: true,
          },
        },
      },
    });

    if (!application) {
      return NextResponse.json(
        { success: false, error: "Application not found" },
        { status: 404 }
      );
    }

    const underwritingCase = await getOrCreateCase(applicationId);



    const [
      profile,
      employment,
      income,
      assets,
      liabilities,
      property,
      declarations,
      notes,
    ] = await Promise.all([
      prisma.borrowerProfile.findFirst({
        where: { applicationId },
        select: {
          firstName: true,
          middleInitial: true,
          lastName: true,
          suffix: true,
          phone: true,
          email: true,
          address: true,
          city: true,
          state: true,
          zip: true,
          yearsAtAddress: true,
        },
      }),
      prisma.borrowerEmployment.findMany({
        where: { applicationId },
        select: {
          employerName: true,
          employerPhone: true,
          employerAddress1: true,
          employerAddress2: true,
          employerCity: true,
          employerState: true,
          employerZip: true,
          employmentType: true,
          employmentStatus: true,
          occupation: true,
          title: true,
          startDate: true,
          endDate: true,
          yearsInIndustry: true,
          monthlyIncome: true,
          annualIncome: true,
          baseIncome: true,
          bonusIncome: true,
          commissionIncome: true,
          overtimeIncome: true,
          otherIncome: true,
          selfEmployed: true,
          isPrimaryEmployment: true,
          verificationStatus: true,
        },
      }),
      prisma.borrowerIncome.findFirst({
        where: { applicationId },
      }),
      prisma.borrowerAssets.findFirst({
        where: { applicationId },
      }),
      prisma.borrowerLiabilities.findFirst({
        where: { applicationId },
      }),
      prisma.borrowerProperty.findFirst({
        where: { applicationId },
      }),
      prisma.borrowerDeclarations.findFirst({
        where: { applicationId },
      }),
      prisma.applicationNote.findMany({
        where: { applicationId },
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          text: true,
          author: true,
          role: true,
          createdAt: true,
        },
      }),
    ]);

    return NextResponse.json({
      success: true,
      data: {
        application,
        underwritingCase: {
          id: underwritingCase.id,
          status: underwritingCase.status,
          decision: underwritingCase.decision,
          ausFinding: underwritingCase.ausFinding,
          conditions: underwritingCase.conditions,
          createdAt: underwritingCase.createdAt,
          updatedAt: underwritingCase.updatedAt,
        },
        form1003: {
          profile,
          employment,
          income,
          assets,
          liabilities,
          property,
          declarations,
        },
        notes,
      },
    });
  } catch (error) {
    console.error("Underwriter application detail error:", error);

    return NextResponse.json(
      { success: false, error: "Unable to load application details" },
      { status: 500 }
    );
  }
}

export async function POST(
  request: Request,
  { params }: RouteContext
) {
  try {
    const session = await getUnderwriter();

    if (!session) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { applicationId } = await params;

    if (!applicationId?.trim()) {
      return NextResponse.json(
        { success: false, error: "Application ID is required" },
        { status: 400 }
      );
    }

    const body = await request.json().catch(() => null);
    const noteText =
      typeof body?.text === "string" ? body.text.trim() : "";

    if (!noteText) {
      return NextResponse.json(
        { success: false, error: "A note is required" },
        { status: 400 }
      );
    }

    if (noteText.length > 10000) {
      return NextResponse.json(
        { success: false, error: "Note cannot exceed 10,000 characters" },
        { status: 400 }
      );
    }

    const applicationExists = await prisma.application.findUnique({
      where: { id: applicationId },
      select: { id: true },
    });

    if (!applicationExists) {
      return NextResponse.json(
        { success: false, error: "Application not found" },
        { status: 404 }
      );
    }

    const author =
      session.fullName?.trim() ||
      session.email?.trim() ||
      "Underwriter";

    const result = await prisma.$transaction(async (tx) => {
      const underwritingCase = await tx.underwritingCase.upsert({
        where: { applicationId },
        update: {},
        create: {
          applicationId,
          status: "PENDING",
        },
      });

      const note = await tx.applicationNote.create({
        data: {
          applicationId,
          text: noteText,
          author,
          role: session.role,
        },
      });

      await tx.timelineEvent.create({
        data: {
          applicationId,
          type: "underwriting_note_added",
          message: "An underwriter added an application note.",
          metadata: {
            noteId: note.id,
            underwriterId: session.userId,
            underwritingCaseId: underwritingCase.id,
          },
        },
      });

      await tx.underwritingEvent.create({
        data: {
          underwritingCaseId: underwritingCase.id,
          eventType: "UNDERWRITER_NOTE_ADDED",
          payload: {
            noteId: note.id,
            applicationId,
            underwriterId: session.userId,
          },
        },
      });

      return { underwritingCase, note };
    });

    return NextResponse.json({
      success: true,
      data: {
        underwritingCaseId: result.underwritingCase.id,
        note: result.note,
      },
    });
  } catch (error) {
    console.error("Underwriter application note error:", error);

    return NextResponse.json(
      { success: false, error: "Unable to save application note" },
      { status: 500 }
    );
  }
}
