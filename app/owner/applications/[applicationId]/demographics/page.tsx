import { requireRole } from "@/lib/auth";
import Link from "next/link";

export default async function OwnerApplicationSectionPage() {
  await requireRole(["OWNER"]);

  return (
    <main className="min-h-screen bg-[#070b11] text-white p-8">
      <h1 className="text-2xl font-semibold mb-3">
        Application Section
      </h1>
      <p className="text-slate-400 mb-6">
        This section has not been implemented in the owner application view.
      </p>
      <Link
        href="/owner/applications"
        className="text-[#00d6a0] underline"
      >
        Back to Applications
      </Link>
    </main>
  );
}