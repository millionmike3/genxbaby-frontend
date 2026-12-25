import { getPrisma } from "@/lib/db/prisma";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import Link from "next/link";

export const dynamic = "force-dynamic";

function money(value: number | null | undefined) {
  return value == null ? "Not provided" : `$${value.toLocaleString()}`;
}

export default async function Step8ReviewSubmit() {
  const session = await auth();

  if (!session || session.role !== "BORROWER" || !session.borrowerId) {
    redirect("/borrower");
  }

  const prisma = await getPrisma();

  const borrower = await prisma.borrower.findUnique({
    where: { id: session.borrowerId },
  });

  if (!borrower) redirect("/borrower");

  const loan = await prisma.application.findFirst({
    where: { borrowerId: borrower.id },
    orderBy: { createdAt: "desc" },
    include: {
      borrowerProperty: true,
      borrowerEmployment: true,
      borrowerIncome: true,
      borrowerAssets: true,
      borrowerLiabilities: true,
      borrowerDeclarations: true,
    },
  });

  if (!loan) {
    return (
      <main className="min-h-screen bg-slate-950 text-white p-6">
        <h1 className="text-xl font-semibold">No active application found</h1>
      </main>
    );
  }

  const property = loan.borrowerProperty[0] ?? null;
  const income = loan.borrowerIncome[0] ?? null;
  const assets = loan.borrowerAssets[0] ?? null;
  const liabilities = loan.borrowerLiabilities[0] ?? null;
  const declarations = loan.borrowerDeclarations[0] ?? null;

  const declarationItems = declarations
    ? [
        ["Bankruptcy", declarations.bankruptcy],
        ["Foreclosure", declarations.foreclosure],
        ["Judgments", declarations.judgments],
        ["Delinquent Federal Debt", declarations.delinquentFederalDebt],
        ["Alimony or Child Support", declarations.alimonyChildSupport],
        ["Co-maker or Endorser", declarations.coMakerEndorser],
        ["Ownership Interest", declarations.ownershipInterest],
        ["Outstanding Liens", declarations.outstandingLiens],
        ["Military Service", declarations.militaryService],
      ] as const
    : [];

  const assetItems = assets
    ? [
        ["Checking", assets.checkingBalance],
        ["Savings", assets.savingsBalance],
        ["Cash on Hand", assets.cashOnHand],
        ["Retirement", assets.retirementBalance],
        ["Investments", assets.investmentBalance],
        ["Other Assets", assets.otherAssets],
        ["Total Assets", assets.totalAssets],
      ] as const
    : [];

  return (
    <main className="min-h-screen bg-slate-950 text-white p-6 space-y-12">
      <header>
        <h1 className="text-3xl font-bold text-[#3CF46B] mb-2">
          Step 8 — Review & Submit
        </h1>
        <p className="text-sm text-slate-400">
          Review your application details before submitting.
        </p>
      </header>

      <section className="bg-neutral-900 border border-neutral-700 rounded-xl p-6 space-y-2">
        <h2 className="text-xl font-semibold mb-3">Borrower Information</h2>
        <p className="text-slate-300 text-sm"><strong>Name:</strong> {borrower.fullName ?? `${borrower.firstName} ${borrower.lastName}`}</p>
        <p className="text-slate-300 text-sm"><strong>Email:</strong> {borrower.email}</p>
        <p className="text-slate-300 text-sm"><strong>Phone:</strong> {borrower.phone ?? "Not provided"}</p>
        <p className="text-slate-400 text-xs"><strong>Application ID:</strong> {loan.id}</p>
      </section>

      <section className="bg-neutral-900 border border-neutral-700 rounded-xl p-6 space-y-3">
        <h2 className="text-xl font-semibold mb-3">Employment</h2>
        {loan.borrowerEmployment.length === 0 ? (
          <p className="text-slate-400 text-sm">No employment records found.</p>
        ) : (
          loan.borrowerEmployment.map((job) => (
            <div key={job.id} className="border-b border-neutral-800 pb-3">
              <p className="text-slate-100 text-sm"><strong>Employer:</strong> {job.employerName}</p>
              <p className="text-slate-300 text-sm"><strong>Position:</strong> {job.title ?? job.occupation ?? "Not provided"}</p>
              <p className="text-slate-300 text-sm">
                <strong>Employment:</strong> {job.employmentStatus}
              </p>
              <p className="text-slate-300 text-sm">
                <strong>Start:</strong> {job.startDate ? job.startDate.toLocaleDateString() : "Not provided"}
              </p>
              <p className="text-slate-300 text-sm">
                <strong>End:</strong> {job.endDate ? job.endDate.toLocaleDateString() : "Present"}
              </p>
              <p className="text-slate-300 text-sm">
                <strong>Monthly Income:</strong> {money(job.monthlyIncome == null ? null : Number(job.monthlyIncome))}
              </p>
            </div>
          ))
        )}
      </section>

      <section className="bg-neutral-900 border border-neutral-700 rounded-xl p-6 space-y-3">
        <h2 className="text-xl font-semibold mb-3">Income</h2>
        {income ? (
          <>
            <p className="text-slate-300 text-sm"><strong>W-2 Monthly:</strong> {money(income.w2IncomeMonthly)}</p>
            <p className="text-slate-300 text-sm"><strong>Contractor Monthly:</strong> {money(income.contractorIncomeMonthly)}</p>
            <p className="text-slate-300 text-sm"><strong>Self-Employment Monthly:</strong> {money(income.selfEmploymentIncomeMonthly)}</p>
            <p className="text-slate-300 text-sm"><strong>Other Monthly:</strong> {money(income.otherIncomeMonthly)}</p>
            <p className="text-slate-100 text-sm"><strong>Total Monthly Income:</strong> {money(income.totalIncomeMonthly)}</p>
          </>
        ) : (
          <p className="text-slate-400 text-sm">No income summary found.</p>
        )}
      </section>

      <section className="bg-neutral-900 border border-neutral-700 rounded-xl p-6 space-y-3">
        <h2 className="text-xl font-semibold mb-3">Assets</h2>
        {assetItems.length ? (
          assetItems.map(([label, value]) => (
            <p key={label} className="text-slate-300 text-sm">
              <strong>{label}:</strong> {money(value)}
            </p>
          ))
        ) : (
          <p className="text-slate-400 text-sm">No asset summary found.</p>
        )}
      </section>

      <section className="bg-neutral-900 border border-neutral-700 rounded-xl p-6 space-y-3">
        <h2 className="text-xl font-semibold mb-3">Liabilities</h2>
        {liabilities ? (
          <>
            <p className="text-slate-300 text-sm"><strong>Credit Card Payments:</strong> {money(liabilities.creditCardPayments)}</p>
            <p className="text-slate-300 text-sm"><strong>Auto Loan Payments:</strong> {money(liabilities.autoLoanPayments)}</p>
            <p className="text-slate-300 text-sm"><strong>Student Loan Payments:</strong> {money(liabilities.studentLoanPayments)}</p>
            <p className="text-slate-300 text-sm"><strong>Personal Loan Payments:</strong> {money(liabilities.personalLoanPayments)}</p>
            <p className="text-slate-300 text-sm"><strong>Collections Payments:</strong> {money(liabilities.collectionsPayments)}</p>
            <p className="text-slate-100 text-sm"><strong>Total Monthly Debt:</strong> {money(liabilities.totalMonthlyDebt)}</p>
          </>
        ) : (
          <p className="text-slate-400 text-sm">No liability summary found.</p>
        )}
      </section>

      <section className="bg-neutral-900 border border-neutral-700 rounded-xl p-6 space-y-3">
        <h2 className="text-xl font-semibold mb-3">Declarations</h2>
        {declarationItems.length ? (
          declarationItems.map(([label, value]) => (
            <p key={label} className="text-slate-300 text-sm">
              <strong>{label}:</strong> {value == null ? "Not answered" : value ? "Yes" : "No"}
            </p>
          ))
        ) : (
          <p className="text-slate-400 text-sm">No declarations found.</p>
        )}
        {declarations?.citizenshipStatus && (
          <p className="text-slate-300 text-sm">
            <strong>Citizenship:</strong> {declarations.citizenshipStatus}
          </p>
        )}
      </section>

      <section className="bg-neutral-900 border border-neutral-700 rounded-xl p-6 space-y-3">
        <h2 className="text-xl font-semibold mb-3">Property Details</h2>
        <p className="text-slate-300 text-sm"><strong>Address:</strong> {property?.propertyAddress ?? loan.propertyAddress ?? "Not provided"}</p>
        <p className="text-slate-300 text-sm"><strong>City:</strong> {property?.propertyCity ?? loan.propertyCity ?? "Not provided"}</p>
        <p className="text-slate-300 text-sm"><strong>State:</strong> {property?.propertyState ?? loan.propertyState ?? "Not provided"}</p>
        <p className="text-slate-300 text-sm"><strong>ZIP:</strong> {property?.propertyZip ?? loan.propertyZip ?? "Not provided"}</p>
        <p className="text-slate-300 text-sm"><strong>Type:</strong> {property?.propertyType ?? loan.propertyType ?? "Not provided"}</p>
        <p className="text-slate-300 text-sm"><strong>Occupancy:</strong> {property?.occupancyType ?? loan.occupancy ?? "Not provided"}</p>
        <p className="text-slate-300 text-sm"><strong>Estimated Value:</strong> {money(property?.estimatedValue ?? loan.propertyValue)}</p>
      </section>

      <section className="bg-neutral-900 border border-neutral-700 rounded-xl p-6 space-y-3">
        <h2 className="text-xl font-semibold mb-3">Loan Details</h2>
        <p className="text-slate-300 text-sm"><strong>Purpose:</strong> {loan.loanPurpose ?? "Not provided"}</p>
        <p className="text-slate-300 text-sm"><strong>Loan Amount:</strong> {money(loan.loanAmount)}</p>
        <p className="text-slate-300 text-sm"><strong>Purchase Price:</strong> {money(loan.purchasePrice)}</p>
        <p className="text-slate-300 text-sm"><strong>Application Status:</strong> {loan.status}</p>
      </section>

      <section className="bg-neutral-900 border border-neutral-700 rounded-xl p-6">
        <form action="/api/borrower/application/step-8" method="POST">
          <input type="hidden" name="applicationId" value={loan.id} />
          <button className="px-6 py-3 bg-[#3CF46B] text-black font-semibold rounded-lg hover:bg-[#32d05f] transition w-full">
            Submit Application
          </button>
        </form>
      </section>

      <Link
        href="/borrower/application"
        className="inline-block px-4 py-2 bg-neutral-700 rounded-md text-sm hover:bg-neutral-600 transition"
      >
        Back to Steps
      </Link>
    </main>
  );
}
