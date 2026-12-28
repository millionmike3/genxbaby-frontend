
import { NextRequest, NextResponse } from "next/server";
import Papa from "papaparse";
import * as XLSX from "xlsx";
import { Prisma } from "@prisma/client";
import { createLeadsInBatches } from "@/lib/db/leads";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const MAX_ROWS = 25000;

const scoreBands = {
  hardshipBand: ["critical", "high", "medium", "low"],
  investorPotentialBand: ["high", "medium", "low"],
  impulsivityBand: ["high", "medium", "low"],
} as const;

const scoreFields = [
  "hardshipScore",
  "hardshipBand",
  "investorPotentialScore",
  "investorPotentialBand",
  "impulsivityScore",
  "impulsivityBand",
] as const;

type ImportRow = Record<string, unknown>;

function normalizeHeader(header: string): string {
  const compact = header
    .replace(/^\uFEFF/, "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

  const aliases: Record<string, string> = {
    fullname: "name",
    leadname: "name",
    emailaddress: "email",
    phonenumber: "phone",
    mobile: "phone",
    mobilenumber: "phone",
    leadsource: "source",

    address: "propertyAddress",
    propertyaddress: "propertyAddress",
    livingsqft: "livingSquareFeet",
    livingsquarefeet: "livingSquareFeet",
    yearbuilt: "yearBuilt",
    lotacres: "lotAcres",

    owner1first: "owner1FirstName",
    owner1firstname: "owner1FirstName",
    owner1last: "owner1LastName",
    owner1lastname: "owner1LastName",
    owner2first: "owner2FirstName",
    owner2firstname: "owner2FirstName",
    owner2last: "owner2LastName",
    owner2lastname: "owner2LastName",
    owner3first: "owner3FirstName",
    owner3firstname: "owner3FirstName",
    owner3last: "owner3LastName",
    owner3lastname: "owner3LastName",
    owner4first: "owner4FirstName",
    owner4firstname: "owner4FirstName",
    owner4last: "owner4LastName",
    owner4lastname: "owner4LastName",

    estimatedvalue: "estimatedValue",
    estimatedequity: "estimatedEquity",
    mortgagebalance: "mortgageBalance",
    openmortgagebalance: "mortgageBalance",

    hardshipscore: "hardshipScore",
    hardshipband: "hardshipBand",
    investorpotentialscore: "investorPotentialScore",
    investorpotentialband: "investorPotentialBand",
    impulsivityscore: "impulsivityScore",
    impulsivityband: "impulsivityBand",
  };

  return aliases[compact] ?? compact;
}

function normalizeRow(row: ImportRow): ImportRow {
  const normalized: ImportRow = {};

  for (const [header, value] of Object.entries(row)) {
    normalized[normalizeHeader(header)] = value;
  }

  return normalized;
}

function optionalText(value: unknown): string | undefined {
  if (value === null || value === undefined) {
    return undefined;
  }

  const result = String(value).trim();

  if (!result || result === "0") {
    return undefined;
  }

  return result;
}

function optionalNumber(value: unknown): number | undefined {
  if (
    value === null ||
    value === undefined ||
    value === "" ||
    value === 0 ||
    value === "0"
  ) {
    return undefined;
  }

  const parsed = Number(
    String(value).replace(/[$,%\s,]/g, "")
  );

  return Number.isFinite(parsed) ? parsed : undefined;
}

function parseScore(value: unknown, field: string): number {
  const parsed = Number(value);

  if (!Number.isFinite(parsed) || parsed < 0 || parsed > 100) {
    throw new Error(`${field} must be a number between 0 and 100`);
  }

  return parsed;
}

function getFirstValue(
  row: ImportRow,
  fields: string[]
): string | undefined {
  for (const field of fields) {
    const value = optionalText(row[field]);

    if (value) {
      return value;
    }
  }

  return undefined;
}

function getAllValues(
  row: ImportRow,
  prefix: string,
  count: number
): string[] {
  const values: string[] = [];

  for (let index = 1; index <= count; index++) {
    const value = optionalText(row[`${prefix}${index}`]);

    if (value) {
      values.push(value);
    }
  }

  return [...new Set(values)];
}

function buildOwnerName(row: ImportRow): string | undefined {
  const firstName = getFirstValue(row, [
    "owner1FirstName",
    "owner1First",
  ]);

  const lastName = getFirstValue(row, [
    "owner1LastName",
    "owner1Last",
  ]);

  const combined = [firstName, lastName]
    .filter(Boolean)
    .join(" ")
    .trim();

  return (
    combined ||
    getFirstValue(row, ["name", "fullName", "leadName"]) ||
    lastName ||
    firstName
  );
}

function buildOwners(
  row: ImportRow
): Array<{ firstName: string; lastName: string }> {
  const owners: Array<{
    firstName: string;
    lastName: string;
  }> = [];

  for (let index = 1; index <= 4; index++) {
    const firstName = optionalText(
      row[`owner${index}FirstName`] ??
      row[`owner${index}First`]
    );

    const lastName = optionalText(
      row[`owner${index}LastName`] ??
      row[`owner${index}Last`]
    );

    if (firstName || lastName) {
      owners.push({
        firstName: firstName ?? "",
        lastName: lastName ?? "",
      });
    }
  }

  return owners;
}

function parseCsv(text: string): ImportRow[] {
  const parsed = Papa.parse<ImportRow>(text, {
    header: true,
    skipEmptyLines: "greedy",
    transformHeader: normalizeHeader,
  });

  if (parsed.errors.length > 0) {
    throw new Error(
      `CSV parsing failed: ${parsed.errors
        .slice(0, 5)
        .map((error) => error.message)
        .join("; ")}`
    );
  }

  return parsed.data;
}

function parseExcel(buffer: ArrayBuffer): {
  rows: ImportRow[];
  sheetName: string;
} {
  const workbook = XLSX.read(buffer, {
    type: "array",
    cellDates: false,
  });

  if (!workbook.SheetNames.length) {
    throw new Error(
      "The Excel workbook does not contain a worksheet"
    );
  }

  const preferredSheet = workbook.SheetNames.find(
    (name) => name.trim().toLowerCase() === "reorganized data"
  );

  const sheetName = preferredSheet ?? workbook.SheetNames[0];
  const worksheet = workbook.Sheets[sheetName];

  const rows = XLSX.utils.sheet_to_json<ImportRow>(worksheet, {
    defval: "",
    raw: false,
    blankrows: false,
  });

  return {
    rows: rows.map(normalizeRow),
    sheetName,
  };
}

function buildPropertyProfile(
  row: ImportRow,
  sheetName: string
): Prisma.InputJsonObject {
  const profile: Record<string, Prisma.InputJsonValue> = {
    sourceSheet: sheetName,
  };

  const textFields = [
    "propertyAddress",
    "city",
    "state",
    "zip",
    "county",
    "apn",
    "propertyType",
    "propertyUse",
    "landUse",
    "subdivision",
    "legalDescription",
    "ownerType",
    "ownerOccupied",
    "vacant",
    "listingStatus",
    "ownerMailingAddress",
    "ownerMailingCity",
    "ownerMailingState",
    "ownerMailingZip",
    "lastSaleDate",
    "mortgageLoanType",
    "lenderName",
  ];

  for (const field of textFields) {
    const value = optionalText(row[field]);

    if (value) {
      profile[field] = value;
    }
  }

  const numberFields = [
    "livingSquareFeet",
    "yearBuilt",
    "lotAcres",
    "lotSquareFeet",
    "bedrooms",
    "bathrooms",
    "unitsCount",
    "estimatedValue",
    "estimatedEquity",
    "mortgageBalance",
    "estimatedEquityPercent",
    "lastSaleAmount",
    "listingPrice",
    "daysOnMarket",
    "ownershipLengthMonths",
    "taxAmount",
    "marketValue",
    "assessedTotalValue",
  ];

  for (const field of numberFields) {
    const value = optionalNumber(row[field]);

    if (value !== undefined) {
      profile[field] = value;
    }
  }

  const owners = buildOwners(row);

  if (owners.length > 0) {
    profile.owners = owners.map((owner) => ({
      firstName: owner.firstName,
      lastName: owner.lastName,
    }));
  }

  const emails = getAllValues(row, "email", 5);
  const wirelessNumbers = getAllValues(row, "wireless", 10);
  const landlineNumbers = getAllValues(row, "landline", 10);

  if (emails.length > 0) {
    profile.additionalEmails = emails;
  }

  if (wirelessNumbers.length > 0) {
    profile.wirelessNumbers = wirelessNumbers;
  }

  if (landlineNumbers.length > 0) {
    profile.landlineNumbers = landlineNumbers;
  }

  return profile as Prisma.InputJsonObject;
}

function prepareLead(
  row: ImportRow,
  sheetName: string
): Prisma.LeadUncheckedCreateInput {
  const name = buildOwnerName(row);

  if (!name) {
    throw new Error(
      "Owner name is missing. Provide Owner 1 First/Last or a Name column."
    );
  }

  const emails = getAllValues(row, "email", 5);
  const wirelessNumbers = getAllValues(row, "wireless", 10);
  const landlineNumbers = getAllValues(row, "landline", 10);

  const email =
    getFirstValue(row, ["email"]) ?? emails[0];

  const phone =
    getFirstValue(row, ["phone"]) ??
    wirelessNumbers[0] ??
    landlineNumbers[0];

  const id = crypto.randomUUID();
  const profile = buildPropertyProfile(row, sheetName);

  const existingScores =
    row.scores &&
    typeof row.scores === "object" &&
    !Array.isArray(row.scores)
      ? (row.scores as Record<string, unknown>)
      : {};

  const scores: Record<string, Prisma.InputJsonValue> = {
    ...existingScores,
    propertyProfile: profile,
  };

  const hasAnyScore = scoreFields.some(
    (field) => optionalText(row[field]) !== undefined
  );

  if (hasAnyScore) {
    for (const field of scoreFields) {
      if (optionalText(row[field]) === undefined) {
        throw new Error(
          `Scoring data is incomplete: ${field} is required`
        );
      }
    }

    const hardshipBand =
      optionalText(row.hardshipBand)?.toLowerCase();

    const investorPotentialBand =
      optionalText(row.investorPotentialBand)?.toLowerCase();

    const impulsivityBand =
      optionalText(row.impulsivityBand)?.toLowerCase();

    if (
      !scoreBands.hardshipBand.includes(
        hardshipBand as (typeof scoreBands.hardshipBand)[number]
      ) ||
      !scoreBands.investorPotentialBand.includes(
        investorPotentialBand as
          (typeof scoreBands.investorPotentialBand)[number]
      ) ||
      !scoreBands.impulsivityBand.includes(
        impulsivityBand as
          (typeof scoreBands.impulsivityBand)[number]
      )
    ) {
      throw new Error("One or more score bands are invalid");
    }

    scores.leadScoring = {
      leadId: id,
      hardshipScore: parseScore(
        row.hardshipScore,
        "hardshipScore"
      ),
      hardshipBand,
      investorPotentialScore: parseScore(
        row.investorPotentialScore,
        "investorPotentialScore"
      ),
      investorPotentialBand,
      impulsivityScore: parseScore(
        row.impulsivityScore,
        "impulsivityScore"
      ),
      impulsivityBand,
      calculatedAt: new Date().toISOString(),
    };
  }

  return {
    id,
    name,
    email,
    phone,
    source:
      optionalText(row.source) ?? "Property List Import",
    scores,
  };
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const uploadedFile = formData.get("file");

    if (
      !uploadedFile ||
      typeof uploadedFile === "string" ||
      typeof uploadedFile.arrayBuffer !== "function"
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "Upload a CSV or Excel file using the file field",
        },
        { status: 400 }
      );
    }

    if (
      uploadedFile.size === 0 ||
      uploadedFile.size > MAX_FILE_SIZE
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "File must be between 1 byte and 5 MB",
        },
        { status: 400 }
      );
    }

    const filename = uploadedFile.name.toLowerCase();

    const isCsv = filename.endsWith(".csv");
    const isExcel =
      filename.endsWith(".xlsx") ||
      filename.endsWith(".xls");

    if (!isCsv && !isExcel) {
      return NextResponse.json(
        {
          success: false,
          error: "Supported formats are .csv, .xlsx, and .xls",
        },
        { status: 400 }
      );
    }

    let rows: ImportRow[];
    let sheetName = "CSV";

    if (isCsv) {
      rows = parseCsv(await uploadedFile.text());
    } else {
      const parsed = parseExcel(
        await uploadedFile.arrayBuffer()
      );

      rows = parsed.rows;
      sheetName = parsed.sheetName;
    }

    if (rows.length === 0 || rows.length > MAX_ROWS) {
      return NextResponse.json(
        {
          success: false,
          error: `File must contain between 1 and ${MAX_ROWS} data rows`,
        },
        { status: 400 }
      );
    }

    const prepared: Prisma.LeadUncheckedCreateInput[] = [];
    const rowErrors: Array<{
      row: number;
      error: string;
    }> = [];

    for (let index = 0; index < rows.length; index++) {
      try {
        prepared.push(
          prepareLead(rows[index], sheetName)
        );
      } catch (error) {
        if (rowErrors.length < 25) {
          rowErrors.push({
            row: index + 2,
            error:
              error instanceof Error
                ? error.message
                : "Invalid row",
          });
        }
      }
    }

    const invalidRows = rows.length - prepared.length;

    if (invalidRows > 0) {
      return NextResponse.json(
        {
          success: false,
          error: "File validation failed. No leads were imported.",
          rowErrors,
          invalidRows,
          totalRows: rows.length,
        },
        { status: 400 }
      );
    }

    const importedCount = await createLeadsInBatches(prepared);

    return NextResponse.json(
      {
        success: true,
        count: importedCount,
        sheetName,
        message: `${importedCount} property-owner leads imported successfully from ${sheetName}`,
      },
      {
        status: 201,
        headers: {
          "Cache-Control": "private, no-store",
        },
      }
    );
  } catch (error) {
    console.error("Lead file import failed:", error);

    return NextResponse.json(
      {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Unable to import leads",
      },
      { status: 500 }
    );
  }
}
