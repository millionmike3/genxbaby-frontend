import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getApplicationPricingForSession } from "@/lib/dal/application-pricing-access";

export async function GET(
  _request: Request,
  context: { params: Promise<{ applicationId: string }> }
) {
  try {
    const session = await auth();

    if (!session) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { applicationId } = await context.params;

    if (!applicationId?.trim()) {
      return NextResponse.json(
        { success: false, error: "Application ID is required" },
        { status: 400 }
      );
    }

    const result = await getApplicationPricingForSession(
      applicationId,
      session
    );

    if (result.status !== 200) {
      return NextResponse.json(
        {
          success: false,
          error:
            result.status === 404
              ? "Application not found"
              : "Forbidden",
        },
        { status: result.status }
      );
    }

    return NextResponse.json({
      success: true,
      data: result.data,
    });
  } catch (error) {
    console.error("Application Pricing Error:", error);

    return NextResponse.json(
      { success: false, error: "Internal Server Error" },
      { status: 500 }
    );
  }
}