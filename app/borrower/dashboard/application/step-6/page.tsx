import { getPrisma } from "@/lib/db/prisma";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function Step6PropertyDetails() {
  const session = await auth();

  if (!session || session.role !== "BORROWER" || !session.borrowerId) {
    redirect("/borrower");
  }

  const prisma = await getPrisma();

  const borrower = await prisma.borrower.findUnique({
    where: { id: session.borrowerId },
    select: { id: true },
  });

  if (!borrower) redirect("/borrower");

  const application = await prisma.application.findFirst({
    where: { borrowerId: borrower.id },
    orderBy: { createdAt: "desc" },
    include: { borrowerProperty: true },
  });

  if (!application) {
    return (
      <main className="min-h-screen bg-slate-950 text-white p-6">
        <h1 className="text-xl font-semibold">No active application found</h1>
      </main>
    );
  }

  const property = application.borrowerProperty[0] ?? null;

  return (
    <main className="min-h-screen bg-slate-950 text-white p-6 space-y-10">
      <header>
        <h1 className="text-2xl font-bold text-[#3CF46B]">
          Step 6 — Property Details
        </h1>
        <p className="text-slate-400 text-sm">
          Tell us about the property you are buying or refinancing.
        </p>
      </header>

      {property && (
        <section className="space-y-4">
          <h2 className="text-lg font-semibold">Current Property Info</h2>
          <div className="bg-neutral-900 border border-neutral-700 rounded-xl p-4 space-y-2">
            <p className="text-slate-100 text-sm">
              <strong>Address:</strong> {property.propertyAddress}
            </p>
            <p className="text-slate-300 text-sm">
              <strong>Type:</strong> {property.propertyType ?? "Not provided"}
            </p>
            <p className="text-slate-300 text-sm">
              <strong>Occupancy:</strong> {property.occupancyType ?? "Not provided"}
            </p>
            <p className="text-slate-300 text-sm">
              <strong>Estimated Value:</strong>{" "}
              {property.estimatedValue == null
                ? "Not provided"
                : `$${property.estimatedValue.toLocaleString()}`}
            </p>
          </div>
        </section>
      )}

      <section className="bg-neutral-900 border border-neutral-700 rounded-xl p-6 space-y-6">
        <h2 className="text-xl font-semibold">Update Property Details</h2>

        <form
          action="/api/borrower/application/step-6"
          method="POST"
          className="space-y-6"
        >
          <input
            type="hidden"
            name="applicationId"
            value={application.id}
          />

          <div className="flex flex-col">
            <label className="text-sm text-slate-400 mb-1">
              Property Address
            </label>
            <input
              type="text"
              name="propertyAddress"
              defaultValue={property?.propertyAddress ?? application.propertyAddress ?? ""}
              required
              className="bg-slate-800 text-white px-3 py-2 rounded-md"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="flex flex-col">
              <label className="text-sm text-slate-400 mb-1">City</label>
              <input
                name="propertyCity"
                defaultValue={property?.propertyCity ?? application.propertyCity ?? ""}
                required
                className="bg-slate-800 text-white px-3 py-2 rounded-md"
              />
            </div>
            <div className="flex flex-col">
              <label className="text-sm text-slate-400 mb-1">State</label>
              <input
                name="propertyState"
                defaultValue={property?.propertyState ?? application.propertyState ?? ""}
                required
                className="bg-slate-800 text-white px-3 py-2 rounded-md"
              />
            </div>
            <div className="flex flex-col">
              <label className="text-sm text-slate-400 mb-1">ZIP Code</label>
              <input
                name="propertyZip"
                defaultValue={property?.propertyZip ?? application.propertyZip ?? ""}
                required
                className="bg-slate-800 text-white px-3 py-2 rounded-md"
              />
            </div>
          </div>

          <div className="flex flex-col">
            <label className="text-sm text-slate-400 mb-1">Property Type</label>
            <select
              name="propertyType"
              required
              defaultValue={property?.propertyType ?? application.propertyType ?? ""}
              className="bg-slate-800 text-white px-3 py-2 rounded-md"
            >
              <option value="">Choose type...</option>
              <option value="SFR">Single-Family Residence</option>
              <option value="CONDO">Condo</option>
              <option value="TOWNHOME">Townhome</option>
              <option value="MULTI_2">2-Unit</option>
              <option value="MULTI_3">3-Unit</option>
              <option value="MULTI_4">4-Unit</option>
            </select>
          </div>

          <div className="flex flex-col">
            <label className="text-sm text-slate-400 mb-1">Occupancy</label>
            <select
              name="occupancyType"
              required
              defaultValue={property?.occupancyType ?? application.occupancy ?? ""}
              className="bg-slate-800 text-white px-3 py-2 rounded-md"
            >
              <option value="">Choose occupancy...</option>
              <option value="PRIMARY">Primary Residence</option>
              <option value="SECONDARY">Second Home</option>
              <option value="INVESTMENT">Investment Property</option>
            </select>
          </div>

          <div className="flex flex-col">
            <label className="text-sm text-slate-400 mb-1">
              Estimated Value
            </label>
            <input
              type="number"
              name="estimatedValue"
              defaultValue={property?.estimatedValue ?? application.propertyValue ?? ""}
              required
              min={0}
              step="1"
              className="bg-slate-800 text-white px-3 py-2 rounded-md"
            />
          </div>

          <button className="px-6 py-3 bg-[#3CF46B] text-black font-semibold rounded-lg hover:bg-[#32d05f] transition">
            Save & Continue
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
