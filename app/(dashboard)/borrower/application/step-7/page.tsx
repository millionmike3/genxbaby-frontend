import { redirect } from "next/navigation";
import { getPrisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

export const dynamic = "force-dynamic";

const loanPurposes = [
  "PURCHASE",
  "REFINANCE_RATE_TERM",
  "REFINANCE_CASH_OUT",
];

export default async function BorrowerApplicationStep7Page() {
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

  return (
    <main className="mx-auto max-w-3xl space-y-6 p-6">
      <div>
        <p className="text-sm text-gray-500">Borrower application · Step 7</p>
        <h1 className="mt-2 text-3xl font-bold">Loan and property details</h1>
        <p className="mt-2 text-gray-600">
          Confirm the purpose of your loan and the relevant property amounts.
        </p>
      </div>

      <section className="rounded-xl border p-5">
        <p className="text-sm text-gray-500">Current application</p>
        <p className="mt-1 font-medium">{application.id}</p>
        <p className="mt-2 text-sm text-gray-600">
          Current loan purpose: {application.loanPurpose || "Not provided"}
        </p>
      </section>

      <form
        action="/api/borrower/application/step-7"
        method="POST"
        className="space-y-5 rounded-xl border p-6"
      >
        <div>
          <label htmlFor="purpose" className="mb-1 block font-medium">
            Loan purpose
          </label>
          <select
            id="purpose"
            name="purpose"
            required
            defaultValue={application.loanPurpose || "PURCHASE"}
            className="w-full rounded-lg border p-3"
          >
            {loanPurposes.map((purpose) => (
              <option key={purpose} value={purpose}>
                {purpose.replaceAll("_", " ")}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="purchasePrice" className="mb-1 block font-medium">
            Property purchase price ($)
          </label>
          <input
            id="purchasePrice"
            name="purchasePrice"
            type="number"
            min="0"
            step="1"
            defaultValue={application.purchasePrice ?? ""}
            className="w-full rounded-lg border p-3"
          />
        </div>

        <div>
          <label htmlFor="loanAmount" className="mb-1 block font-medium">
            Requested loan amount ($)
          </label>
          <input
            id="loanAmount"
            name="loanAmount"
            type="number"
            min="0"
            step="1"
            defaultValue={application.loanAmount ?? ""}
            className="w-full rounded-lg border p-3"
          />
        </div>

        <button
          type="submit"
          className="w-full rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white"
        >
          Save and continue
        </button>
      </form>
    </main>
  );
}
