import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

export const dynamic = "force-dynamic";

function readNonNegativeNumber(formData: FormData, key: string) {
  const raw = formData.get(key);
  if (raw === null || raw === "") return 0;

  const value = Number(raw);
  if (!Number.isFinite(value) || value < 0) return null;

  return value;
}

export async function POST(request: Request) {
  const session = await getSession();

  if (!session) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  if (session.role !== "BORROWER" || !session.borrowerId) {
    return NextResponse.redirect(new URL("/unauthorized", request.url));
  }

  const formData = await request.formData();

  const loanType = String(formData.get("loanType") ?? "CONVENTIONAL");
  const allowedLoanTypes = ["CONVENTIONAL", "FHA", "VA", "NONQM"];

  if (!allowedLoanTypes.includes(loanType)) {
    return NextResponse.json({ error: "Invalid loan program." }, { status: 400 });
  }

  const downPayment = readNonNegativeNumber(formData, "downPayment");
  const monthlyTaxes = readNonNegativeNumber(formData, "monthlyTaxes");
  const monthlyInsurance = readNonNegativeNumber(formData, "monthlyInsurance");
  const monthlyHoa = readNonNegativeNumber(formData, "monthlyHoa");

  const interestRate = Number(formData.get("interestRate"));
  const termYears = Number(formData.get("termYears"));

  if (
    downPayment === null ||
    monthlyTaxes === null ||
    monthlyInsurance === null ||
    monthlyHoa === null ||
    !Number.isFinite(interestRate) ||
    interestRate < 0 ||
    interestRate > 30 ||
    ![10, 15, 20, 30].includes(termYears)
  ) {
    return NextResponse.json(
      { error: "Please enter valid calculator values." },
      { status: 400 }
    );
  }

  const prisma = getPrisma();

  const application = await prisma.application.findFirst({
    where: { borrowerId: session.borrowerId },
    orderBy: { createdAt: "desc" },
  });

  if (!application) {
    return NextResponse.redirect(new URL("/borrower/application", request.url));
  }

  const incomeRecords = await prisma.borrowerIncome.findMany({
    where: {
      borrowerId: session.borrowerId,
      applicationId: application.id,
    },
  });

  const monthlyIncome = incomeRecords.reduce((total, item) => {
    const componentTotal =
      (item.w2IncomeMonthly ?? 0) +
      (item.contractorIncomeMonthly ?? 0) +
      (item.selfEmploymentIncomeMonthly ?? 0) +
      (item.otherIncomeMonthly ?? 0);

    return total + (item.totalIncomeMonthly ?? componentTotal);
  }, 0);

  if (monthlyIncome <= 0) {
    return NextResponse.json(
      { error: "No monthly income is available on your application. Update your application before calculating." },
      { status: 400 }
    );
  }

  const maximumHousingPayment =
    monthlyIncome * 0.45 -
    monthlyTaxes -
    monthlyInsurance -
    monthlyHoa;

  const monthlyRate = interestRate / 100 / 12;
  const numberOfPayments = termYears * 12;

  let maxLoanAmount = 0;

  if (maximumHousingPayment > 0) {
    if (monthlyRate === 0) {
      maxLoanAmount = maximumHousingPayment * numberOfPayments;
    } else {
      const factor = Math.pow(1 + monthlyRate, numberOfPayments);
      maxLoanAmount =
        maximumHousingPayment * ((factor - 1) / (monthlyRate * factor));
    }
  }

  maxLoanAmount = Math.max(0, Math.floor(maxLoanAmount));
  const maxPurchasePrice = Math.max(
    0,
    Math.floor(maxLoanAmount + downPayment)
  );

  const resultUrl = new URL("/affordability/result", request.url);
  resultUrl.searchParams.set("loanType", loanType);
  resultUrl.searchParams.set("maxLoanAmount", String(maxLoanAmount));
  resultUrl.searchParams.set("maxPurchasePrice", String(maxPurchasePrice));

  return NextResponse.redirect(resultUrl);
}
