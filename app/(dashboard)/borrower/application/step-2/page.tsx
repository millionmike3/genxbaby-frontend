import { redirect } from "next/navigation";
import { getPrisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

export const dynamic = "force-dynamic";

const employmentTypes = [
  "W2",
  "SELF_EMPLOYED",
  "CONTRACTOR",
  "GIG_WORKER",
  "MILITARY",
  "RETIRED",
  "UNEMPLOYED",
];

const employmentStatuses = [
  "CURRENT",
  "FORMER",
  "LEAVE_OF_ABSENCE",
  "TERMINATED",
];

export default async function BorrowerApplicationStep2Page() {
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
      borrowerEmployment: {
        where: { applicationId: application.id },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  if (!borrower) redirect("/borrower/application");

  return (
    <main className="mx-auto max-w-3xl space-y-6 p-6">
      <div>
        <p className="text-sm text-gray-500">Borrower application · Step 2</p>
        <h1 className="mt-2 text-3xl font-bold">Employment information</h1>
        <p className="mt-2 text-gray-600">
          Provide your current or most recent employment information.
        </p>
      </div>

      {borrower.borrowerEmployment.length > 0 && (
        <section className="space-y-3 rounded-xl border p-5">
          <h2 className="text-lg font-semibold">Employment on file</h2>
          {borrower.borrowerEmployment.map((job) => (
            <div key={job.id} className="border-b pb-3 last:border-0">
              <p className="font-medium">{job.employerName}</p>
              <p className="text-sm text-gray-600">
                {job.title || "Title not provided"} · {job.employmentType}
              </p>
              <p className="text-sm text-gray-600">
                {job.employmentStatus}
                {job.startDate
                  ? ` · Started ${job.startDate.toLocaleDateString("en-US")}`
                  : ""}
                {job.endDate
                  ? ` · Ended ${job.endDate.toLocaleDateString("en-US")}`
                  : ""}
              </p>
            </div>
          ))}
        </section>
      )}

      <form
        action="/api/borrower/application/step-2"
        method="POST"
        className="space-y-5 rounded-xl border p-6"
      >
        <div>
          <label htmlFor="employerName" className="mb-1 block font-medium">
            Employer name
          </label>
          <input
            id="employerName"
            name="employerName"
            required
            className="w-full rounded-lg border p-3"
          />
        </div>

        <div>
          <label htmlFor="title" className="mb-1 block font-medium">
            Job title
          </label>
          <input
            id="title"
            name="title"
            className="w-full rounded-lg border p-3"
          />
        </div>

        <div>
          <label htmlFor="employmentType" className="mb-1 block font-medium">
            Employment type
          </label>
          <select
            id="employmentType"
            name="employmentType"
            required
            defaultValue="W2"
            className="w-full rounded-lg border p-3"
          >
            {employmentTypes.map((type) => (
              <option key={type} value={type}>
                {type.replaceAll("_", " ")}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="employmentStatus" className="mb-1 block font-medium">
            Employment status
          </label>
          <select
            id="employmentStatus"
            name="employmentStatus"
            required
            defaultValue="CURRENT"
            className="w-full rounded-lg border p-3"
          >
            {employmentStatuses.map((status) => (
              <option key={status} value={status}>
                {status.replaceAll("_", " ")}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="startDate" className="mb-1 block font-medium">
            Start date
          </label>
          <input
            id="startDate"
            name="startDate"
            type="date"
            required
            className="w-full rounded-lg border p-3"
          />
        </div>

        <div>
          <label htmlFor="endDate" className="mb-1 block font-medium">
            End date (if applicable)
          </label>
          <input
            id="endDate"
            name="endDate"
            type="date"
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
