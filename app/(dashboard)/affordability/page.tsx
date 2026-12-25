import { redirect } from "next/navigation";
import Link from "next/link";
import { getPrisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function AffordabilityPage() {
  const session = await getSession();

  if (!session) redirect("/login");
  if (session.role !== "BORROWER" || !session.borrowerId) {
    redirect("/unauthorized");
  }

  const prisma = getPrisma();

  const application = await prisma.application.findFirst({
    where: { borrowerId: session.borrowerId },
    orderBy: { createdAt: "desc" },
  });

  if (!application) redirect("/borrower/application");

  const borrower = await prisma.borrower.findUnique({
    where: { id: session.borrowerId },
    include: {
      borrowerIncome: {
        where: { applicationId: application.id },
      },
      borrowerAssets: {
        where: { applicationId: application.id },
      },
    },
  });

  if (!borrower) redirect("/borrower/application");

  const monthlyIncome = borrower.borrowerIncome.reduce((total, item) => {
    const componentTotal =
      (item.w2IncomeMonthly ?? 0) +
      (item.contractorIncomeMonthly ?? 0) +
      (item.selfEmploymentIncomeMonthly ?? 0) +
      (item.otherIncomeMonthly ?? 0);

    return total + (item.totalIncomeMonthly ?? componentTotal);
  }, 0);

  const totalAssets = borrower.borrowerAssets.reduce((total, item) => {
    const componentTotal =
      (item.checkingBalance ?? 0) +
      (item.savingsBalance ?? 0) +
      (item.cashOnHand ?? 0) +
      (item.retirementBalance ?? 0) +
      (item.investmentBalance ?? 0) +
      (item.otherAssets ?? 0);

    return total + (item.totalAssets ?? componentTotal);
  }, 0);

  return (
    <main className="mx-auto max-w-4xl space-y-6 p-6">
      <div>
        <Link href="/borrower/dashboard" className="text-sm text-blue-600">
          Back to dashboard
        </Link>
        <h1 className="mt-3 text-3xl font-bold">Affordability Calculator</h1>
        <p className="mt-2 text-gray-600">
          Estimate a potential mortgage amount using your submitted financial
          information. This is an estimate, not a loan approval.
        </p>
      </div>

      <section className="grid gap-4 rounded-xl border p-5 sm:grid-cols-2">
        <div>
          <p className="text-sm text-gray-500">Monthly income on file</p>
          <p className="text-2xl font-semibold">
            {monthlyIncome.toLocaleString("en-US", {
              style: "currency",
              currency: "USD",
              maximumFractionDigits: 0,
            })}
          </p>
        </div>
        <div>
          <p className="text-sm text-gray-500">Assets on file</p>
          <p className="text-2xl font-semibold">
            {totalAssets.toLocaleString("en-US", {
              style: "currency",
              currency: "USD",
              maximumFractionDigits: 0,
            })}
          </p>
        </div>
      </section>

      <form
        action="/api/affordability/calc"
        method="POST"
        className="space-y-5 rounded-xl border p-6"
      >
        <div>
          <label htmlFor="loanType" className="mb-1 block font-medium">
            Loan program
          </label>
          <select
            id="loanType"
            name="loanType"
            defaultValue="CONVENTIONAL"
            className="w-full rounded-lg border p-3"
          >
            <option value="CONVENTIONAL">Conventional</option>
            <option value="FHA">FHA</option>
            <option value="VA">VA</option>
            <option value="NONQM">Non-QM</option>
          </select>
        </div>

        <div>
          <label htmlFor="downPayment" className="mb-1 block font-medium">
            Down payment ($)
          </label>
          <input
            id="downPayment"
            name="downPayment"
            type="number"
            min="0"
            step="1"
            defaultValue="50000"
            required
            className="w-full rounded-lg border p-3"
          />
        </div>

        <div>
          <label htmlFor="interestRate" className="mb-1 block font-medium">
            Estimated annual interest rate (%)
          </label>
          <input
            id="interestRate"
            name="interestRate"
            type="number"
            min="0"
            max="30"
            step="0.01"
            defaultValue="7"
            required
            className="w-full rounded-lg border p-3"
          />
        </div>

        <div>
          <label htmlFor="termYears" className="mb-1 block font-medium">
            Loan term
          </label>
          <select
            id="termYears"
            name="termYears"
            defaultValue="30"
            className="w-full rounded-lg border p-3"
          >
            <option value="30">30 years</option>
            <option value="20">20 years</option>
            <option value="15">15 years</option>
            <option value="10">10 years</option>
          </select>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="monthlyTaxes" className="mb-1 block text-sm font-medium">
              Monthly taxes ($)
            </label>
            <input
              id="monthlyTaxes"
              name="monthlyTaxes"
              type="number"
              min="0"
              step="1"
              defaultValue="0"
              className="w-full rounded-lg border p-3"
            />
          </div>
          <div>
            <label htmlFor="monthlyInsurance" className="mb-1 block text-sm font-medium">
              Monthly insurance ($)
            </label>
            <input
              id="monthlyInsurance"
              name="monthlyInsurance"
              type="number"
              min="0"
              step="1"
              defaultValue="0"
              className="w-full rounded-lg border p-3"
            />
          </div>
          <div>
            <label htmlFor="monthlyHoa" className="mb-1 block text-sm font-medium">
              Monthly HOA ($)
            </label>
            <input
              id="monthlyHoa"
              name="monthlyHoa"
              type="number"
              min="0"
              step="1"
              defaultValue="0"
              className="w-full rounded-lg border p-3"
            />
          </div>
        </div>

        <button
          type="submit"
          className="w-full rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white"
        >
          Calculate affordability
        </button>
      </form>
    </main>
  );
}
