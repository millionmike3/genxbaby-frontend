import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getSession } from "@/lib/session";

const PRICING_ROLES = new Set([
  "ADMIN",
  "OWNER",
  "STAFF",
  "LOAN_OFFICER",
  "UNDERWRITER",
  "INVESTOR",
  "PROCESSOR",
  "SERVICING",
]);

const RATE_TYPES: Record<string, string> = {
  "30": "30yr_fixed",
  "15": "15yr_fixed",
  "10": "10yr_fixed",
  "7": "7_1_arm",
  "5": "5_1_arm",
};

const PRODUCTS: Record<string, string> = {
  conventional: "standard",
  conforming: "standard",
  standard: "standard",
  jumbo: "jumbo",
  "non-qm": "non_qm",
  non_qm: "non_qm",
  dscr: "dscr",
  "bank statement": "bank_statement",
  bank_statement: "bank_statement",
  "asset qualifier": "asset_qualifier",
  asset_qualifier: "asset_qualifier",
};

function numberField(
  value: FormDataEntryValue | null,
  name: string,
  min: number,
  max: number
): number {
  if (typeof value !== "string" || value.trim() === "") {
    throw new Error(`${name} is required.`);
  }

  const parsed = Number(value);

  if (!Number.isFinite(parsed) || parsed < min || parsed > max) {
    throw new Error(`${name} must be between ${min} and ${max}.`);
  }

  return parsed;
}

export async function POST(request: Request) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("auth_token")?.value;

    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const session = await getSession(token);

    if (!session) {
      return NextResponse.json(
        { error: "Invalid or expired session" },
        { status: 401 }
      );
    }

    if (!PRICING_ROLES.has(session.role)) {
      return NextResponse.json(
        { error: "Internal pricing access required" },
        { status: 403 }
      );
    }

    const form = await request.formData();

    let fico: number;
    let ltv: number;
    let loanAmount: number;
    let dti: number | undefined;

    try {
      fico = numberField(form.get("creditScore"), "Credit score", 300, 850);
      ltv = numberField(form.get("ltv"), "LTV", 0.01, 100);
      loanAmount = numberField(form.get("loanAmount"), "Loan amount", 1, 100000000);

      const dtiValue = form.get("dti");
      dti =
        typeof dtiValue === "string" && dtiValue.trim() !== ""
          ? numberField(dtiValue, "DTI", 0, 100)
          : undefined;
    } catch (error) {
      return NextResponse.json(
        { error: error instanceof Error ? error.message : "Invalid inputs" },
        { status: 400 }
      );
    }

    const term = String(form.get("term") ?? "30").trim();
    const rateType = RATE_TYPES[term];

    if (!rateType) {
      return NextResponse.json(
        { error: "Unsupported term. Choose 30, 15, 10, 7, or 5 years." },
        { status: 400 }
      );
    }

    const rawProduct = String(form.get("product") ?? "conventional")
      .trim()
      .toLowerCase();
    const productType = PRODUCTS[rawProduct];

    if (!productType) {
      return NextResponse.json(
        { error: "Unsupported product type." },
        { status: 400 }
      );
    }

    const occupancyInput = String(form.get("occupancy") ?? "")
      .trim()
      .toLowerCase();

    const occupancyMap: Record<string, string> = {
      primary: "primary",
      "second home": "second_home",
      second_home: "second_home",
      investment: "investment",
    };

    const occupancy = occupancyMap[occupancyInput];

    if (!occupancy) {
      return NextResponse.json(
        { error: "Occupancy must be Primary, Second Home, or Investment." },
        { status: 400 }
      );
    }

    const purposeInput = String(form.get("purpose") ?? "")
      .trim()
      .toLowerCase();

    const purposeMap: Record<string, string> = {
      purchase: "purchase",
      refinance: "rate_term",
      refi: "rate_term",
      "rate and term": "rate_term",
      rate_term: "rate_term",
      "cash-out": "cash_out",
      cash_out: "cash_out",
      "delayed financing": "delayed_financing",
      delayed_financing: "delayed_financing",
    };

    const purpose = purposeMap[purposeInput];

    if (!purpose) {
      return NextResponse.json(
        { error: "Unsupported loan purpose." },
        { status: 400 }
      );
    }

    const configuredUrl = process.env.PRICING_ENGINE_URL?.trim();

    if (!configuredUrl) {
      return NextResponse.json(
        { error: "Pricing service is not configured." },
        { status: 500 }
      );
    }

    let baseUrl: URL;

    try {
      baseUrl = new URL(configuredUrl);
    } catch {
      return NextResponse.json(
        { error: "Pricing service URL is invalid." },
        { status: 500 }
      );
    }

    if (
      baseUrl.protocol !== "https:" &&
      !["localhost", "127.0.0.1"].includes(baseUrl.hostname)
    ) {
      return NextResponse.json(
        { error: "Pricing service must use HTTPS." },
        { status: 500 }
      );
    }

    // Loan Officers use the existing Substantial Funding execution source.
    // Investor selection remains available to other authorized roles.
    const investor =
      session.role === "LOAN_OFFICER"
        ? "SubstantialFunding"
        : String(form.get("investor") ?? "SubstantialFunding").trim();

    const allowedInvestors = new Set([
      "SubstantialFunding",
      "Bayview",
      "AXA",
      "Wealthfront",
    ]);

    if (!allowedInvestors.has(investor)) {
      return NextResponse.json(
        { error: "Unsupported investor selection." },
        { status: 400 }
      );
    }

    const propertyType = String(
      form.get("property_type") ?? "single_family"
    ).trim();

    const allowedPropertyTypes = new Set([
      "single_family",
      "condo",
      "non_warrantable_condo",
      "2_4_unit",
      "mixed_use",
    ]);

    if (!allowedPropertyTypes.has(propertyType)) {
      return NextResponse.json(
        { error: "Unsupported property type." },
        { status: 400 }
      );
    }

    const payload: Record<string, unknown> = {
      fico,
      ltv,
      loan_amount: loanAmount,
      investor,
      property_type: propertyType,
      occupancy,
      purpose,
      product_type: productType,
      rate_type: rateType,
      version: 2,
    };

    if (dti !== undefined) payload.dti = dti;

    const state = form.get("state");
    if (typeof state === "string" && state.trim()) {
      payload.state = state.trim().toUpperCase();
    }

    const upstream = await fetch(
      new URL("/pricing/quote", baseUrl).toString(),
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
        cache: "no-store",
        signal: AbortSignal.timeout(20000),
      }
    );

    const responseText = await upstream.text();

    let responseBody: unknown;

    try {
      responseBody = responseText ? JSON.parse(responseText) : {};
    } catch {
      return NextResponse.json(
        { error: "Pricing engine returned an invalid response." },
        { status: 502 }
      );
    }

    if (session.role === "LOAN_OFFICER") {
      if (!upstream.ok) {
        return NextResponse.json(
          { error: "Unable to price this scenario. Please review the inputs." },
          { status: upstream.status }
        );
      }

      const body =
        responseBody !== null &&
        typeof responseBody === "object" &&
        !Array.isArray(responseBody)
          ? (responseBody as Record<string, unknown>)
          : null;

      const result =
        body?.result !== null &&
        typeof body?.result === "object" &&
        !Array.isArray(body.result)
          ? (body.result as Record<string, unknown>)
          : null;

      const finalRate = result?.final_rate;

      if (typeof finalRate !== "number" || !Number.isFinite(finalRate)) {
        return NextResponse.json(
          { error: "Pricing engine did not return a valid final rate." },
          { status: 502 }
        );
      }

      // Deliberately return no base rate, adjustments, investor details,
      // pricing components, metadata, or execution information.
      return NextResponse.json({
        result: { final_rate: finalRate },
      });
    }

    // Preserve the existing response for other authorized roles.
    return NextResponse.json(responseBody, { status: upstream.status });
  } catch (error) {
    console.error("Scenario pricing proxy error:", error);

    return NextResponse.json(
      { error: "Unable to connect to the pricing engine." },
      { status: 502 }
    );
  }
}

