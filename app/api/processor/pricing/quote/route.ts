import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getSession } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("auth_token")?.value;

    if (!token) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const session = await getSession(token);

    if (!session) {
      return NextResponse.json(
        { error: "Invalid or expired session" },
        { status: 401 }
      );
    }

    if (session.role !== "PROCESSOR") {
      return NextResponse.json(
        { error: "Processor access required" },
        { status: 403 }
      );
    }

    let input: Record<string, unknown>;

    try {
      input = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON request body" },
        { status: 400 }
      );
    }

    if (!input || typeof input !== "object" || Array.isArray(input)) {
      return NextResponse.json(
        { error: "Invalid quote request" },
        { status: 400 }
      );
    }

    // Explicit allowlist: no borrower IDs, application IDs,
    // investor selection, product controls, or client-supplied identity.
    const allowedFields = [
      "fico",
      "ltv",
      "loan_amount",
      "property_type",
      "occupancy",
      "purpose",
      "dti",
      "dscr",
      "state",
    ];

    const unexpectedFields = Object.keys(input).filter(
      (key) => !allowedFields.includes(key)
    );

    if (unexpectedFields.length > 0) {
      return NextResponse.json(
        { error: "Request contains unsupported fields" },
        { status: 400 }
      );
    }

    const payload: Record<string, unknown> = {
      fico: input.fico,
      ltv: input.ltv,
      loan_amount: input.loan_amount,
      property_type: input.property_type,
      occupancy: input.occupancy,
      purpose: input.purpose,
    };

    for (const field of ["dti", "dscr", "state"]) {
      if (
        input[field] !== undefined &&
        input[field] !== null &&
        input[field] !== ""
      ) {
        payload[field] = input[field];
      }
    }

    const configuredUrl = process.env.PRICING_ENGINE_URL?.trim();

    if (!configuredUrl) {
      console.error("PRICING_ENGINE_URL is not configured");
      return NextResponse.json(
        { error: "Pricing service is not configured" },
        { status: 500 }
      );
    }

    let baseUrl: URL;

    try {
      baseUrl = new URL(configuredUrl);
    } catch {
      return NextResponse.json(
        { error: "Pricing service URL is invalid" },
        { status: 500 }
      );
    }

    if (
      baseUrl.protocol !== "https:" &&
      !["localhost", "127.0.0.1"].includes(baseUrl.hostname)
    ) {
      return NextResponse.json(
        { error: "Pricing service must use HTTPS" },
        { status: 500 }
      );
    }

    const endpoint = new URL(
      "/pricing/processor/quote",
      baseUrl.toString()
    );

    const upstream = await fetch(endpoint.toString(), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
      cache: "no-store",
    });

    const responseText = await upstream.text();

    let responseBody: unknown;

    try {
      responseBody = responseText ? JSON.parse(responseText) : {};
    } catch {
      console.error("Pricing engine returned a non-JSON response");
      return NextResponse.json(
        { error: "Pricing service returned an invalid response" },
        { status: 502 }
      );
    }

    return NextResponse.json(responseBody, {
      status: upstream.status,
    });
  } catch (error) {
    console.error("Processor quote proxy error:", error);

    return NextResponse.json(
      { error: "Unable to process quote request" },
      { status: 502 }
    );
  }
}
