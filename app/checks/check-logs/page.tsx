export const dynamic = "force-dynamic";

import { getPrisma } from "@/lib/db/prisma";
import CheckTable from "../CheckTable";

export default async function CheckLogsPage() {
  const prisma = await getPrisma();

  const checks = await prisma.check.findMany({
    orderBy: { createdAt: "desc" },
    include: { bankProfile: true }, // FIXED
  });

  const banks = await prisma.bankProfile.findMany({
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="p-10 space-y-6">
      <h1 className="text-3xl font-bold">Check Logs</h1>

      <CheckTable checks={checks} banks={banks} />
    </div>
  );
}
