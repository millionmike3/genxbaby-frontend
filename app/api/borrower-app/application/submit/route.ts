import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const allowedEmploymentTypes = [
  "W2",
  "SELF_EMPLOYED",
  "CONTRACTOR",
  "GIG_WORKER",
  "MILITARY",
] as const;

type EmploymentType = (typeof allowedEmploymentTypes)[number];

function isEmploymentType(value: unknown): value is EmploymentType {
  return (
    typeof value === "string" &&
    allowedEmploymentTypes.includes(value as EmploymentType)
  );
}

function optionalAmount(value: unknown): number | null {
  if (value === undefined || value === null || value === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function amountOrZero(value: number | null): number {
  return value ?? 0;
}

function optionalDate(value: unknown): Date | null {
  if (value === undefined || value === null || value === "") return null;
  const parsed = new Date(String(value));
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function isDateInputValid(value: unknown): boolean {
  return (
    value === undefined ||
    value === null ||
    value === "" ||
    optionalDate(value) !== null
  );
}

function rounded(value: number): number {
  return Math.round(value);
}

export async function POST(req: Request) {
  try {
    const body = await req.json();

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json(
        { success: false, error: "A valid application payload is required." },
        { status: 400 }
      );
    }

    const employmentType = body.employmentType;

    if (!isEmploymentType(employmentType)) {
      return NextResponse.json(
        { success: false, error: "A valid employment type is required." },
        { status: 400 }
      );
    }

    const hasAdditionalEmployment = body.hasAdditionalEmployment === true;
    const hasPreviousEmployment = body.hasPrevEmployment === true;

    if (
      typeof body.empName !== "string" ||
      !body.empName.trim()
    ) {
      return NextResponse.json(
        { success: false, error: "Current employer name is required." },
        { status: 400 }
      );
    }

    if (
      hasAdditionalEmployment &&
      (
        typeof body.addEmpName !== "string" ||
        !body.addEmpName.trim() ||
        !isEmploymentType(body.addEmpType)
      )
    ) {
      return NextResponse.json(
        { success: false, error: "Additional employment requires an employer name and valid employment type." },
        { status: 400 }
      );
    }

    if (
      hasPreviousEmployment &&
      (
        typeof body.prevEmpName !== "string" ||
        !body.prevEmpName.trim() ||
        !isEmploymentType(body.prevEmpType)
      )
    ) {
      return NextResponse.json(
        { success: false, error: "Previous employment requires an employer name and valid employment type." },
        { status: 400 }
      );
    }

    const yearsRaw = body.empYears;
    const monthsRaw = body.empMonths;

    const yearsValue =
      yearsRaw === undefined || yearsRaw === null || yearsRaw === ""
        ? 0
        : Number(yearsRaw);

    const monthsValue =
      monthsRaw === undefined || monthsRaw === null || monthsRaw === ""
        ? 0
        : Number(monthsRaw);

    if (
      !Number.isFinite(yearsValue) ||
      yearsValue < 0 ||
      !Number.isInteger(monthsValue) ||
      monthsValue < 0 ||
      monthsValue > 11
    ) {
      return NextResponse.json(
        { success: false, error: "Employment experience must contain valid years and months." },
        { status: 400 }
      );
    }

    const hasIndustryExperience =
      (yearsRaw !== undefined && yearsRaw !== null && yearsRaw !== "") ||
      (monthsRaw !== undefined && monthsRaw !== null && monthsRaw !== "");

    const yearsInIndustry = hasIndustryExperience
      ? Number((yearsValue + monthsValue / 12).toFixed(2))
      : null;

    const amountFields = [
      "empBase",
      "empOvertime",
      "empBonus",
      "empCommission",
      "empMilitary",
      "empOther",
      "addEmpBase",
      "prevEmpIncome",
      "otherIncomeAmount",
    ] as const;

    const amounts: Record<(typeof amountFields)[number], number | null> =
      {} as Record<(typeof amountFields)[number], number | null>;

    for (const field of amountFields) {
      const value = optionalAmount(body[field]);

      if (
        body[field] !== undefined &&
        body[field] !== null &&
        body[field] !== "" &&
        (value === null || value < 0)
      ) {
        return NextResponse.json(
          { success: false, error: `The monthly amount for ${field} must be a valid nonnegative number.` },
          { status: 400 }
        );
      }

      amounts[field] = value;
    }

    const currentStartDate = optionalDate(body.empStart);
    const additionalStartDate = optionalDate(body.addEmpStart);
    const previousStartDate = optionalDate(body.prevEmpStart);
    const previousEndDate = optionalDate(body.prevEmpEnd);

    if (
      !isDateInputValid(body.empStart) ||
      !isDateInputValid(body.addEmpStart) ||
      !isDateInputValid(body.prevEmpStart) ||
      !isDateInputValid(body.prevEmpEnd)
    ) {
      return NextResponse.json(
        { success: false, error: "One or more employment dates are invalid." },
        { status: 400 }
      );
    }

    const currentBase = amountOrZero(amounts.empBase);
    const currentOvertime = amountOrZero(amounts.empOvertime);
    const currentBonus = amountOrZero(amounts.empBonus);
    const currentCommission = amountOrZero(amounts.empCommission);
    const currentMilitary = amountOrZero(amounts.empMilitary);
    const currentOther = amountOrZero(amounts.empOther);

    const currentMonthlyTotal =
      currentBase +
      currentOvertime +
      currentBonus +
      currentCommission +
      currentMilitary +
      currentOther;

    const additionalBase = hasAdditionalEmployment
      ? amountOrZero(amounts.addEmpBase)
      : 0;


    const otherSourceIncome = amountOrZero(amounts.otherIncomeAmount);

    const additionalType = hasAdditionalEmployment
      ? (body.addEmpType as EmploymentType)
      : null;

    const currentEmploymentOther =
      currentMilitary + currentOther;


    let w2Monthly = 0;
    let contractorMonthly = 0;
    let selfEmploymentMonthly = 0;
    let otherEmploymentMonthly = 0;

    if (employmentType === "MILITARY") {
      otherEmploymentMonthly += currentMonthlyTotal;
    } else {
      const currentClassifiedIncome =
        currentMonthlyTotal - currentEmploymentOther;

      if (employmentType === "W2") {
        w2Monthly += currentClassifiedIncome;
      } else if (
        employmentType === "CONTRACTOR" ||
        employmentType === "GIG_WORKER"
      ) {
        contractorMonthly += currentClassifiedIncome;
      } else if (employmentType === "SELF_EMPLOYED") {
        selfEmploymentMonthly += currentClassifiedIncome;
      }

      otherEmploymentMonthly += currentEmploymentOther;
    }

    if (hasAdditionalEmployment && additionalType) {
      if (additionalType === "W2") {
        w2Monthly += additionalBase;
      } else if (
        additionalType === "CONTRACTOR" ||
        additionalType === "GIG_WORKER"
      ) {
        contractorMonthly += additionalBase;
      } else if (additionalType === "SELF_EMPLOYED") {
        selfEmploymentMonthly += additionalBase;
      } else if (additionalType === "MILITARY") {
        otherEmploymentMonthly += additionalBase;
      }
    }

    const totalCurrentMonthly =
      currentMonthlyTotal +
      additionalBase +
      otherSourceIncome;

    const otherIncomeMonthly =
      otherEmploymentMonthly + otherSourceIncome;

    const borrowerIncomeData = {
      w2IncomeMonthly: rounded(w2Monthly),
      contractorIncomeMonthly: rounded(contractorMonthly),
      selfEmploymentIncomeMonthly: rounded(selfEmploymentMonthly),
      otherIncomeMonthly: rounded(otherIncomeMonthly),
      totalIncomeMonthly: rounded(totalCurrentMonthly),
    };

    const result = await prisma.$transaction(async (tx) => {
      // 1. Borrower
      const borrower = await tx.borrower.upsert({
        where: { email: body.email },
        update: {
          phone: body.cellPhone ?? body.homePhone ?? null,
          fullName: `${body.firstName} ${body.lastName}`,
        },
        create: {
          firstName: body.firstName,
          middleName: body.middleName ?? null,
          lastName: body.lastName,
          fullName: `${body.firstName} ${body.lastName}`,
          email: body.email,
          phone: body.cellPhone ?? body.homePhone ?? null,
          ssn: body.ssn,
          dob: new Date(body.dob),
          citizenship: body.citizenship ?? null,
        },
      });

      // 2. Application
      const application = await tx.application.create({
        data: {
          borrowerId: borrower.id,
          loanAmount: body.loanAmount ? Number(body.loanAmount) : null,
          loanPurpose: body.loanPurpose ?? null,
          incomeMonthly: rounded(totalCurrentMonthly),
          propertyAddress: body.propertyAddress ?? null,
          propertyCity: body.propertyCity ?? null,
          propertyState: body.propertyState ?? null,
          propertyZip: body.propertyZip ?? null,
          propertyCounty: body.propertyCounty ?? null,
          units: body.units ? Number(body.units) : null,
          occupancy: body.occupancy ?? null,
          propertyType: body.propertyType ?? null,
          status: "SUBMITTED",
          full1003Json: body,
        },
      });

      // 3. Borrower profile
      await tx.borrowerProfile.create({
        data: {
          borrowerId: borrower.id,
          applicationId: application.id,
          firstName: body.firstName,
          middleInitial: body.middleInitial ?? null,
          lastName: body.lastName,
          suffix: body.suffix ?? null,
          dob: new Date(body.dob),
          ssn: body.ssn,
          phone: body.cellPhone ?? body.homePhone ?? null,
          email: body.email,
          address: body.mailingAddress ?? body.propertyAddress ?? "",
          city: body.mailingCity ?? body.propertyCity ?? "",
          state: body.mailingState ?? body.propertyState ?? "",
          zip: body.mailingZip ?? body.propertyZip ?? "",
          yearsAtAddress: body.yearsAtAddress
            ? Number(body.yearsAtAddress)
            : null,
        },
      });

      // 4. Current employment
      await tx.borrowerEmployment.create({
        data: {
          borrowerId: borrower.id,
          applicationId: application.id,
          employerName: body.empName.trim(),
          employerPhone: body.empPhone ?? null,
          employerAddress1: body.empStreet ?? null,
          employerCity: body.empCity ?? null,
          employerState: body.empState ?? null,
          employerZip: body.empZip ?? null,
          employmentType,
          employmentStatus: "CURRENT",
          title: body.empTitle ?? null,
          startDate: currentStartDate,
          yearsInIndustry,
          baseIncome: amounts.empBase,
          overtimeIncome: amounts.empOvertime,
          bonusIncome: amounts.empBonus,
          commissionIncome: amounts.empCommission,
          otherIncome:
            amounts.empOther === null && amounts.empMilitary === null
              ? null
              : currentOther + currentMilitary,
          monthlyIncome: currentMonthlyTotal,
          selfEmployed: employmentType === "SELF_EMPLOYED",
          isPrimaryEmployment: true,
        },
      });

      // 5. Additional current employment, when supplied
      if (hasAdditionalEmployment && additionalType) {
        await tx.borrowerEmployment.create({
          data: {
            borrowerId: borrower.id,
            applicationId: application.id,
            employerName: body.addEmpName.trim(),
            employerPhone: body.addEmpPhone ?? null,
            employmentType: additionalType,
            employmentStatus: "CURRENT",
            title: body.addEmpTitle ?? null,
            startDate: additionalStartDate,
            baseIncome: amounts.addEmpBase,
            monthlyIncome: additionalBase,
            selfEmployed: additionalType === "SELF_EMPLOYED",
            isPrimaryEmployment: false,
          },
        });
      }

      // 6. Previous employment, excluded from current income
      if (hasPreviousEmployment) {
        await tx.borrowerEmployment.create({
          data: {
            borrowerId: borrower.id,
            applicationId: application.id,
            employerName: body.prevEmpName.trim(),
            employmentType: body.prevEmpType,
            employmentStatus: "FORMER",
            title: body.prevEmpTitle ?? null,
            startDate: previousStartDate,
            endDate: previousEndDate,
            baseIncome: amounts.prevEmpIncome,
            monthlyIncome: amountOrZero(amounts.prevEmpIncome),
            selfEmployed: body.prevEmpType === "SELF_EMPLOYED",
            isPrimaryEmployment: false,
          },
        });
      }

      // 7. Normalized monthly income summary.
      // Annual values remain null because the form collects monthly amounts.
      await tx.borrowerIncome.create({
        data: {
          borrowerId: borrower.id,
          applicationId: application.id,
          w2IncomeAnnual: null,
          w2IncomeMonthly: borrowerIncomeData.w2IncomeMonthly,
          contractorIncomeAnnual: null,
          contractorIncomeMonthly: borrowerIncomeData.contractorIncomeMonthly,
          selfEmploymentIncomeAnnual: null,
          selfEmploymentIncomeMonthly:
            borrowerIncomeData.selfEmploymentIncomeMonthly,
          otherIncomeAnnual: null,
          otherIncomeMonthly: borrowerIncomeData.otherIncomeMonthly,
          totalIncomeMonthly: borrowerIncomeData.totalIncomeMonthly,
        },
      });

      // 8. Assets � normalize the nested 1003 form arrays.
      const formRows = (value: unknown): Record<string, unknown>[] =>
        Array.isArray(value)
          ? value.filter(
              (item): item is Record<string, unknown> =>
                item !== null && typeof item === "object" && !Array.isArray(item)
            )
          : [];

      const sumRowAmounts = (
        rows: Record<string, unknown>[],
        field: string
      ): number | null => {
        let found = false;
        const total = rows.reduce((sum, row) => {
          const amount = optionalAmount(row[field]);
          if (amount === null) return sum;
          found = true;
          return sum + amount;
        }, 0);
        return found ? rounded(total) : null;
      };

      const accounts = formRows(body.accounts);
      const otherAssetRows = formRows(body.otherAssets);
      const liabilities = formRows(body.liabilities);

      const accountTotal = (matches: (type: string) => boolean): number | null =>
        sumRowAmounts(
          accounts.filter((account) =>
            matches(String(account.type ?? "").trim().toLowerCase())
          ),
          "value"
        );

      const checkingBalance = accountTotal((type) => type === "checking");
      const savingsBalance = accountTotal((type) => type === "savings");
      const retirementBalance = accountTotal(
        (type) =>
          type.includes("retirement") ||
          type.includes("401") ||
          type.includes("ira")
      );
      const investmentBalance = accountTotal(
        (type) =>
          type.includes("money market") ||
          type === "cd" ||
          type.includes("mutual fund") ||
          type === "stocks" ||
          type === "bonds"
      );

      const otherAccountBalance = accountTotal(
        (type) =>
          type.includes("trust") ||
          type.includes("cash value life insurance")
      );
      const otherAssetAmount = sumRowAmounts(otherAssetRows, "value");

      const cashOnHand = optionalAmount(body.cashOnHand);
      const otherAssetsTotal =
        otherAccountBalance === null && otherAssetAmount === null
          ? null
          : rounded((otherAccountBalance ?? 0) + (otherAssetAmount ?? 0));

      const assetValues = [
        checkingBalance,
        savingsBalance,
        cashOnHand,
        retirementBalance,
        investmentBalance,
        otherAssetsTotal,
      ];
      const hasAssetValues = assetValues.some((value) => value !== null);
      const totalAssets = hasAssetValues
        ? rounded(assetValues.reduce((sum, value) => sum + (value ?? 0), 0))
        : optionalAmount(body.totalAssets);

      await tx.borrowerAssets.create({
        data: {
          borrowerId: borrower.id,
          applicationId: application.id,
          checkingBalance,
          savingsBalance,
          cashOnHand,
          retirementBalance,
          investmentBalance,
          otherAssets: otherAssetsTotal,
          totalAssets,
        },
      });

      // 9. Liabilities � retain the submitted detail in full1003Json.
      const creditCardPayments = sumRowAmounts(
        liabilities.filter(
          (item) =>
            String(item.type ?? "").trim().toLowerCase() === "revolving"
        ),
        "payment"
      );


      const totalMonthlyDebt = sumRowAmounts(liabilities, "payment");

      await tx.borrowerLiabilities.create({
        data: {
          borrowerId: borrower.id,
          applicationId: application.id,
          creditCardPayments:
            creditCardPayments ?? optionalAmount(body.creditCardPayments),
          autoLoanPayments: optionalAmount(body.autoLoanPayments),
          studentLoanPayments: optionalAmount(body.studentLoanPayments),
          personalLoanPayments: optionalAmount(body.personalLoanPayments),
          collectionsPayments: optionalAmount(body.collectionsPayments),
          otherDebtPayments: optionalAmount(body.otherDebtPayments),
          totalMonthlyDebt:
            totalMonthlyDebt ?? optionalAmount(body.totalMonthlyDebt),
        },
      });

      // 10. Property
      await tx.borrowerProperty.create({
        data: {
          borrowerId: borrower.id,
          applicationId: application.id,
          propertyAddress: body.propertyAddress ?? "",
          propertyCity: body.propertyCity ?? "",
          propertyState: body.propertyState ?? "",
          propertyZip: body.propertyZip ?? "",
          occupancyType: body.occupancy ?? null,
          propertyType: body.propertyType ?? null,
          purchasePrice: body.purchasePrice ? Number(body.purchasePrice) : null,
          estimatedValue: body.propertyValue ? Number(body.propertyValue) : null,
          loanAmount: body.loanAmount ? Number(body.loanAmount) : null,
          downPayment: body.downPayment ? Number(body.downPayment) : null,
          downPaymentSource: body.downPaymentSource ?? null,
        },
      });

      // 11. Declarations
      await tx.borrowerDeclarations.create({
        data: {
          borrowerId: borrower.id,
          applicationId: application.id,
          bankruptcy: body.decBankruptcy ?? null,
          foreclosure: body.decForeclosure ?? null,
          judgments: body.decJudgments ?? null,
          delinquentFederalDebt: body.decFederalDebt ?? null,
          alimonyChildSupport: body.decAlimonyChildSupport ?? null,
          coMakerEndorser: body.decCoMakerEndorser ?? null,
          ownershipInterest: body.decOwnershipInterest ?? null,
          outstandingLiens: body.decOutstandingLiens ?? null,
          citizenshipStatus: body.citizenship ?? null,
          militaryService: body.militaryService ?? null,
        },
      });

      // 12. Demographics
      await tx.borrowerDemographics.create({
        data: {
          borrowerId: borrower.id,
          applicationId: application.id,
          ethnicity: body.ethnicity ?? null,
          race: body.race ?? null,
          sex: body.sex ?? null,
          collectionMethod: body.demographicMethod ?? null,
        },
      });

      // UnderwritingCase is created on the underwriter's first open or note.
      return {
        borrowerId: borrower.id,
        applicationId: application.id,
      };
    });

    return NextResponse.json(
      {
        success: true,
        borrowerId: result.borrowerId,
        applicationId: result.applicationId,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("1003 Submit Error:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Internal server error submitting application.",
      },
      { status: 500 }
    );
  }
}