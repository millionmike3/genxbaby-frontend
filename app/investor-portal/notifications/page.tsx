import { auth } from "@/lib/auth";
import { getPrisma } from "@/lib/prisma";
import { redirect } from "next/navigation";

export default async function InvestorNotificationsPage() {
  const session = await auth();
  if (!session || session.role !== "INVESTOR" || !session.userId) redirect("/login");

  const prisma = await getPrisma();
  const investor = await prisma.investor.findFirst({
    where: { userId: session.userId },
    select: { id: true },
  });

  if (!investor) redirect("/login");

  const onboarding = await prisma.investorOnboarding.findFirst({
    where: { investorId: investor.id },
    orderBy: { createdAt: "desc" },
    select: { status: true },
  });

  if (onboarding?.status !== "APPROVED") {
    return <main className="p-8 text-white"><h1 className="text-4xl font-bold">Notifications</h1><p className="mt-3 text-slate-400">Available after investor onboarding approval.</p></main>;
  }

  return (
    <main className="space-y-8 p-8 text-white">
      <header>
        <h1 className="text-4xl font-bold">Notifications</h1>
        <p className="mt-2 text-lg text-slate-300">
          Investor account updates and important notices.
        </p>
      </header>
      <section className="rounded-xl border border-slate-700 bg-slate-800/60 p-6">
        <p className="text-slate-300">
          The investor-specific notification feed is not connected to a supported notification data source yet. No alerts are fabricated or borrowed from administrator notifications.
        </p>
      </section>
    </main>
  );
}
