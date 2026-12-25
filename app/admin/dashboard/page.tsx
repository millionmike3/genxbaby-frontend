import { requireRole } from "@/lib/auth";
import { getCurrentUser } from "@/lib/session";
import { getPrisma } from "@/lib/prisma";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  await requireRole(["ADMIN"]);
  const user = await getCurrentUser();

  if (!user || user.role !== "ADMIN") {
    return (
      <main className="min-h-screen bg-slate-950 text-white p-8">
        <h1 className="text-2xl font-bold">Admin access required</h1>
        <Link href="/admin/login" className="underline text-emerald-400">
          Admin Login
        </Link>
      </main>
    );
  }

  const prisma = await getPrisma();

  const [
    totalUsers,
    borrowers,
    investors,
    applications,
    fraudEvents,
    pricingSignals,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.borrower.count(),
    prisma.investor.count(),
    prisma.application.count(),
    prisma.fraudEvent.count(),
    prisma.pricingResult.count(),
  ]);

  const cards = [
    ["Total Users", totalUsers],
    ["Borrowers", borrowers],
    ["Investors", investors],
    ["Mortgage Applications", applications],
    ["Fraud Events", fraudEvents],
    ["Pricing Results", pricingSignals],
  ];

  const links = [
    ["User Management", "/admin/users"],
    ["Mortgage Applications", "/admin/mortgages"],
    ["Property Intelligence", "/admin/properties"],
    ["Pricing Engine", "/admin/pricing"],
    ["Underwriting Dashboard", "/admin/underwriting"],
    ["Fraud Intelligence", "/admin/fraud"],
    ["Investor Management", "/admin/investors"],
    ["Investor Funding Requests", "/admin/funding"],
    ["Servicing Engine", "/admin/servicing"],
    ["Pipeline Dashboard", "/admin/pipeline"],
    ["System Analytics", "/admin/analytics"],
    ["Configuration & Integrations", "/admin/config"],
  ];

  return (
    <main className="min-h-screen bg-slate-950 text-white px-6 md:px-12 py-12 space-y-10">
      <header>
        <h1 className="text-3xl font-bold text-emerald-400">Admin Dashboard</h1>
        <p className="text-slate-400 mt-2">
          Welcome back, {user.username ?? user.email ?? "Administrator"}.
        </p>
      </header>

      <section>
        <h2 className="text-xl font-semibold mb-4">System Overview</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {cards.map(([label, value]) => (
            <div key={label} className="border border-slate-800 bg-slate-900 rounded-lg p-5">
              <p className="text-sm text-slate-400">{label}</p>
              <p className="text-3xl font-bold text-emerald-400 mt-2">
                {Number(value).toLocaleString()}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="border border-slate-800 rounded-xl p-6">
        <h2 className="text-xl font-semibold text-emerald-400 mb-4">Admin Tools</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {links.map(([label, href]) => (
            <Link
              key={href}
              href={href}
              className="rounded-lg border border-slate-700 bg-slate-900 p-4 hover:border-emerald-400"
            >
              {label}
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
