import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";

export const dynamic = "force-dynamic";

type SearchParams = {
  loanType?: string;
  maxLoanAmount?: string;
  maxPurchasePrice?: string;
};

const allowedLoanTypes = ["CONVENTIONAL", "FHA", "VA", "NONQM"];

function formatCurrency(value: number) {
  return value.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  });
}

export default async function AffordabilityResultPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const session = await getSession();

  if (!session) redirect("/login");
  if (session.role !== "BORROWER" || !session.borrowerId) {
    redirect("/unauthorized");
  }

  const params = await searchParams;
  const loanType = params.loanType ?? "CONVENTIONAL";
  const maxLoanAmount = Number(params.maxLoanAmount);
  const maxPurchasePrice = Number(params.maxPurchasePrice);

  const valid =
    allowedLoanTypes.includes(loanType) &&
    Number.isFinite(maxLoanAmount) &&
    Number.isFinite(maxPurchasePrice) &&
    maxLoanAmount >= 0 &&
    maxPurchasePrice >= 0;

  if (!valid) redirect("/affordability");

  return (
    <main className="mx-auto max-w-3xl space-y-6 p-6">
      <div>
        <p className="text-sm text-gray-500">Affordability estimate</p>
        <h1 className="mt-2 text-3xl font-bold">Your estimated results</h1>
        <p className="mt-2 text-gray-600">
          Program: {loanType}
        </p>
      </div>

      <section className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border p-6">
          <p className="text-sm text-gray-500">Estimated maximum loan amount</p>
          <p className="mt-2 text-3xl font-bold">
            {formatCurrency(maxLoanAmount)}
          </p>
        </div>
        <div className="rounded-xl border p-6">
          <p className="text-sm text-gray-500">Estimated maximum purchase price</p>
          <p className="mt-2 text-3xl font-bold">
            {formatCurrency(maxPurchasePrice)}
          </p>
        </div>
      </section>

      <p className="text-sm text-gray-600">
        This calculator provides an estimate only. Actual qualification,
        available loan amount, pricing, and approval depend on verified income,
        assets, liabilities, credit, property details, program requirements,
        and underwriting.
      </p>

      <div className="flex flex-wrap gap-3">
        <Link
          href="/affordability"
          className="rounded-lg border px-5 py-3 font-medium"
        >
          Recalculate
        </Link>
        <Link
          href="/borrower/dashboard"
          className="rounded-lg bg-blue-600 px-5 py-3 font-medium text-white"
        >
          Return to dashboard
        </Link>
      </div>
    </main>
  );
}
