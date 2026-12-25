import { requireRole } from "@/lib/auth";
import { getPrisma } from "@/lib/db/prisma";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function ApplicationsListPage() {
  await requireRole(["OWNER"]);

  const prisma = getPrisma();

  const applications = await prisma.application.findMany({
    orderBy: { updatedAt: "desc" },
    select: {
      id: true,
      propertyAddress: true,
      status: true,
      updatedAt: true,
      borrower: {
        select: {
          firstName: true,
          lastName: true,
        },
      },
    },
  });

  return (
    <div className="p-8 space-y-10 text-white">
      <h1 className="text-3xl font-bold text-[#4EE38A] mb-4">
        Applications Dashboard
      </h1>

      <div className="border border-slate-800 rounded-lg overflow-x-auto">
        <table className="w-full text-sm text-slate-300">
          <thead>
            <tr className="border-b border-slate-700 bg-slate-800/40">
              <th className="py-3 px-2 text-left">Borrower</th>
              <th className="py-3 px-2 text-left">Property</th>
              <th className="py-3 px-2 text-left">Status</th>
              <th className="py-3 px-2 text-left">Updated</th>
              <th className="py-3 px-2 text-left">Action</th>
            </tr>
          </thead>
          <tbody>
            {applications.map((app) => (
              <tr key={app.id} className="border-b border-slate-800">
                <td className="py-3 px-2">
                  {app.borrower
                    ? `${app.borrower.firstName} ${app.borrower.lastName}`
                    : "Unknown borrower"}
                </td>
                <td className="py-3 px-2">{app.propertyAddress ?? "—"}</td>
                <td className="py-3 px-2">{app.status}</td>
                <td className="py-3 px-2">
                  {app.updatedAt
                    ? new Date(app.updatedAt).toLocaleString()
                    : "—"}
                </td>
                <td className="py-3 px-2">
                  <Link
                    href={`/owner/applications/${app.id}`}
                    className="text-[#4EE38A] hover:underline"
                  >
                    Review
                  </Link>
                </td>
              </tr>
            ))}
            {applications.length === 0 && (
              <tr>
                <td colSpan={5} className="py-8 text-center text-slate-400">
                  No applications found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
