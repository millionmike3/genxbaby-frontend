import { requireRole } from "@/lib/auth";
import { getPrisma } from "@/lib/prisma";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function AdminApplicationDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireRole(["ADMIN"]);
  const { id } = await params;
  const prisma = await getPrisma();

  const app = await prisma.application.findUnique({
    where: { id },
    include: {
      borrower: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          fullName: true,
          email: true,
          phone: true,
        },
      },
      underwriting: true,
    },
  });

  if (!app) {
    return (
      <main className="min-h-screen bg-slate-950 text-white p-6">
        <h1 className="text-2xl font-bold">Application Not Found</h1>
        <Link href="/admin/applications" className="text-emerald-400 mt-4 inline-block">
          Back to applications
        </Link>
      </main>
    );
  }

  const borrowerName =
    app.borrower?.fullName ||
    [app.borrower?.firstName, app.borrower?.lastName]
      .filter(Boolean).join(" ") ||
    "Unlinked borrower";

  const uw = app.underwriting;

  return (
    <main className="min-h-screen bg-slate-950 text-white p-6 space-y-8">
      <header>
        <Link href="/admin/applications" className="text-sm text-emerald-400 hover:underline">
          ← Applications
        </Link>
        <h1 className="text-3xl font-bold mt-3">Application Detail</h1>
        <p className="text-xs text-slate-500 font-mono mt-2">{app.id}</p>
      </header>

      <section className="grid gap-4 md:grid-cols-2">
        <article className="rounded-xl border border-slate-800 bg-slate-900 p-5 space-y-2">
          <h2 className="text-lg font-semibold">Borrower</h2>
          <p>{borrowerName}</p>
          <p className="text-sm text-slate-400">{app.borrower?.email ?? "—"}</p>
          <p className="text-sm text-slate-400">{app.borrower?.phone ?? "—"}</p>
        </article>

        <article className="rounded-xl border border-slate-800 bg-slate-900 p-5 space-y-2">
          <h2 className="text-lg font-semibold">Application Status</h2>
          <p>Status: {app.status}</p>
          <p>Stage: {app.stage}</p>
          <p>Milestone: {app.milestone}</p>
          <p>Created: {new Date(app.createdAt).toLocaleString()}</p>
        </article>
      </section>

      <section className="rounded-xl border border-slate-800 bg-slate-900 p-5 space-y-3">
        <h2 className="text-lg font-semibold">Loan and Property</h2>
        <p>Loan amount: {app.loanAmount == null ? "—" : `$${app.loanAmount.toLocaleString()}`}</p>
        <p>Loan purpose: {app.loanPurpose ?? "—"}</p>
        <p>Loan type: {app.loanType ?? "—"}</p>
        <p>Property: {app.propertyAddress ?? "—"}</p>
        <p>
          Location: {[app.propertyCity, app.propertyState, app.propertyZip]
            .filter(Boolean).join(", ") || "—"}
        </p>
        <p>Property type: {app.propertyType ?? "—"}</p>
        <p>Occupancy: {app.occupancy ?? "—"}</p>
        <p>Purchase price: {app.purchasePrice == null ? "—" : `$${app.purchasePrice.toLocaleString()}`}</p>
      </section>

      <section className="rounded-xl border border-slate-800 bg-slate-900 p-5 space-y-3">
        <h2 className="text-lg font-semibold">Recorded Scores</h2>
        <p>Fraud score: {app.fraudScore ?? "—"}</p>
        <p>Behavior score: {app.behaviorScore ?? "—"}</p>
        <p>Underwriting score: {app.underwritingScore ?? "—"}</p>
        <p>Routing score: {app.routingScore ?? "—"}</p>
      </section>

      <section className="rounded-xl border border-slate-800 bg-slate-900 p-5 space-y-3">
        <h2 className="text-lg font-semibold">Underwriting Record</h2>
        {uw ? (
          <>
            <p>Decision: {uw.decision ?? "Pending"}</p>
            <p>Status: {uw.status}</p>
            <p>DTI: {uw.dti ?? "—"}</p>
            <p>LTV: {uw.ltv ?? "—"}</p>
            <p>CLTV: {uw.cltv ?? "—"}</p>
            <p>Risk score: {uw.riskScore ?? "—"}</p>
            <p>Fraud score: {uw.fraudScore ?? "—"}</p>
            <p>AUS finding: {uw.ausFinding ?? "—"}</p>
            <p>Final rate: {uw.finalRate == null ? "—" : `${uw.finalRate}%`}</p>
          </>
        ) : (
          <p className="text-sm text-slate-400">No underwriting record currently exists.</p>
        )}
      </section>

      <p className="text-xs text-slate-500">
        Read-only administrative view. Underwriting decisions are handled by the underwriting service.
      </p>
    </main>
  );
}
