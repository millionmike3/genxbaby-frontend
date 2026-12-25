import { auth } from "@/lib/auth";
import { getPrisma } from "@/lib/prisma";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function InvestorProfilePage() {
  const session = await auth();

  if (!session || session.role !== "INVESTOR" || !session.userId) {
    redirect("/login");
  }

  const prisma = await getPrisma();
  const investor = await prisma.investor.findFirst({
    where: { userId: session.userId },
    select: {
      name: true,
      email: true,
      phone: true,
      createdAt: true,
    },
  });

  return (
    <main className="space-y-8 p-8 text-white">
      <header>
        <h1 className="text-4xl font-bold">Profile & Settings</h1>
        <p className="mt-2 text-slate-300">
          Contact information associated with your investor account.
        </p>
      </header>

      {!investor ? (
        <p className="text-slate-400">No investor profile is linked to this account.</p>
      ) : (
        <section className="max-w-2xl space-y-4 rounded-xl border border-slate-700 bg-slate-800/60 p-6">
          <h2 className="text-xl font-semibold">Contact Information</h2>
          <p><span className="text-slate-400">Name:</span> {investor.name || "Not provided"}</p>
          <p><span className="text-slate-400">Email:</span> {investor.email || "Not provided"}</p>
          <p><span className="text-slate-400">Phone:</span> {investor.phone || "Not provided"}</p>
          <p className="text-sm text-slate-400">
            Investor profile created {investor.createdAt.toLocaleDateString()}.
          </p>
        </section>
      )}
    </main>
  );
}
