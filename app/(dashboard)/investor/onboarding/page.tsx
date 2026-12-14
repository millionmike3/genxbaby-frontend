import { redirect } from "next/navigation";
import { getPrisma } from "@/lib/db/prisma";
import { getSession } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function InvestorOnboardingPage() {
  const session = await getSession();

  if (!session) redirect("/login");
  if (session.role !== "INVESTOR") redirect("/unauthorized");

  const prisma = await getPrisma();

  const investor = await prisma.investor.findFirst({
    where: { userId: session.userId },
    orderBy: { id: "asc" },
  });

  const onboarding = investor
    ? await prisma.investorOnboarding.findFirst({
        where: { investorId: investor.id },
        orderBy: { createdAt: "desc" },
      })
    : null;

  let savedDetails: Record<string, unknown> = {};

  if (onboarding?.notes) {
    try {
      const parsed: unknown = JSON.parse(onboarding.notes);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        savedDetails = parsed as Record<string, unknown>;
      }
    } catch {
      savedDetails = {};
    }
  }

  const profile =
    typeof savedDetails.profile === "string" ? savedDetails.profile : "";

  const accredited =
    typeof savedDetails.accredited === "boolean"
      ? savedDetails.accredited
      : false;

  const commitment =
    typeof savedDetails.initialCommitment === "number"
      ? savedDetails.initialCommitment
      : "";

  return (
    <main className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-white">Investor Onboarding</h1>
        <p className="mt-2 text-slate-300">
          Complete your investor profile and submit documentation for review.
        </p>
      </div>

      {onboarding && (
        <div className="rounded-lg border border-slate-700 bg-slate-900 p-4">
          <p className="text-sm text-slate-300">
            Application status:{" "}
            <strong className="text-white">{onboarding.status}</strong>
          </p>
          <p className="mt-1 text-xs text-slate-400">
            KYC documents are subject to review. Uploading a document does not
            constitute verification or approval.
          </p>
        </div>
      )}

      <form
        action="/api/investor/onboarding"
        method="POST"
        encType="multipart/form-data"
        className="space-y-5 rounded-xl border border-slate-700 bg-slate-900 p-6"
      >
        <div>
          <label htmlFor="fullName" className="mb-2 block text-sm text-slate-300">
            Full legal name
          </label>
          <input
            id="fullName"
            name="fullName"
            defaultValue={investor?.name ?? session.fullName ?? ""}
            required
            maxLength={150}
            className="w-full rounded-lg border border-slate-600 bg-slate-950 p-3 text-white"
          />
        </div>

        <div>
          <label htmlFor="email" className="mb-2 block text-sm text-slate-300">
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            defaultValue={investor?.email ?? session.email ?? ""}
            required
            maxLength={254}
            className="w-full rounded-lg border border-slate-600 bg-slate-950 p-3 text-white"
          />
        </div>

        <div>
          <label htmlFor="phone" className="mb-2 block text-sm text-slate-300">
            Phone
          </label>
          <input
            id="phone"
            name="phone"
            type="tel"
            defaultValue={investor?.phone ?? ""}
            required
            maxLength={30}
            className="w-full rounded-lg border border-slate-600 bg-slate-950 p-3 text-white"
          />
        </div>

        <div>
          <label htmlFor="accredited" className="mb-2 block text-sm text-slate-300">
            Accredited investor declaration
          </label>
          <select
            id="accredited"
            name="accredited"
            defaultValue={accredited ? "yes" : "no"}
            required
            className="w-full rounded-lg border border-slate-600 bg-slate-950 p-3 text-white"
          >
            <option value="yes">Yes</option>
            <option value="no">No</option>
          </select>
        </div>

        <div>
          <label htmlFor="profile" className="mb-2 block text-sm text-slate-300">
            Investment profile
          </label>
          <select
            id="profile"
            name="profile"
            defaultValue={profile}
            required
            className="w-full rounded-lg border border-slate-600 bg-slate-950 p-3 text-white"
          >
            <option value="">Choose profile...</option>
            <option value="CONSERVATIVE">Conservative</option>
            <option value="BALANCED">Balanced</option>
            <option value="AGGRESSIVE">Aggressive</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="initialCommitment"
            className="mb-2 block text-sm text-slate-300"
          >
            Initial investment commitment
          </label>
          <input
            id="initialCommitment"
            name="initialCommitment"
            type="number"
            min="0"
            step="0.01"
            defaultValue={commitment}
            className="w-full rounded-lg border border-slate-600 bg-slate-950 p-3 text-white"
          />
        </div>

        <div>
          <label htmlFor="kycDoc" className="mb-2 block text-sm text-slate-300">
            KYC document (PDF, JPEG, or PNG; maximum 10 MB)
          </label>
          <input
            id="kycDoc"
            name="kycDoc"
            type="file"
            accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
            required
            className="block w-full text-sm text-slate-300"
          />
        </div>

        <button
          type="submit"
          className="rounded-lg bg-purple-600 px-6 py-3 font-semibold text-white hover:bg-purple-700"
        >
          Submit for Review
        </button>
      </form>
    </main>
  );
}
