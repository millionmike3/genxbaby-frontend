import { getSession } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function LoanOfficerPricingViewer() {
  const session = await getSession();

  if (!session || session.role !== "LOAN_OFFICER") {
    return (
      <main className="min-h-screen bg-slate-950 text-white p-6">
        <h1 className="text-xl font-semibold">Access denied</h1>
        <p className="text-slate-400 mt-2">
          This pricing view is available to authorized Loan Officers only.
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-950 text-white p-6 space-y-4">
      <h1 className="text-2xl font-bold text-[#3CF46B]">
        Borrower Pricing
      </h1>
      <p className="text-slate-400">
        Internal pricing configuration is restricted. Use the borrower-specific
        scenario workflow to access the final rate returned for an authorized quote.
      </p>
    </main>
  );
}
