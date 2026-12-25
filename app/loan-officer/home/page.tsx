import { auth } from "@/lib/auth";
import { getPrisma } from "@/lib/db/prisma";

export const dynamic = "force-dynamic";

const ACTIVE_LEAD_STATUSES = [
  "NEW",
  "QUALIFYING",
  "QUALIFIED",
  "ASSIGNED",
  "CONTACTED",
  "ENGAGED",
  "APPLICATION_STARTED",
] as const;

export default async function LoanOfficerHomePage() {
  const session = await auth();

  if (!session || session.role !== "LOAN_OFFICER") {
    return <main className="min-h-screen bg-slate-950 text-white p-8">Unauthorized</main>;
  }

  const prisma = await getPrisma();

  const officer = await prisma.loanOfficer.findUnique({
    where: { userId: session.userId },
    select: { id: true },
  });

  if (!officer) {
    return <main className="min-h-screen bg-slate-950 text-white p-8">Loan Officer profile not found.</main>;
  }

  const now = new Date();
  const threeDaysFromNow = new Date(now.getTime() + 3 * 86400000);

  const [tasks, leads, pipelineLoans, rateLocks] = await Promise.all([
    prisma.task.findMany({
      where: { assigneeId: session.userId, status: "OPEN" },
      orderBy: { createdAt: "asc" },
      take: 20,
      select: { id: true, title: true, status: true, createdAt: true },
    }),
    prisma.leadOpportunity.findMany({
      where: {
        assignedToUserId: session.userId,
        status: { in: [...ACTIVE_LEAD_STATUSES] },
      },
      orderBy: [{ score: "desc" }, { createdAt: "desc" }],
      take: 20,
      include: {
        lead: {
          select: { name: true, email: true, phone: true, source: true },
        },
      },
    }),
    prisma.application.findMany({
      where: { loanOfficerId: officer.id },
      orderBy: { createdAt: "desc" },
      take: 50,
      select: {
        id: true,
        loanAmount: true,
        status: true,
        milestone: true,
        createdAt: true,
        borrower: { select: { fullName: true, email: true } },
      },
    }),
    prisma.rateLock.findMany({
      where: {
        application: { is: { loanOfficerId: officer.id } },
        expires_at: { gte: now },
      },
      orderBy: { expires_at: "asc" },
      take: 20,
      select: {
        id: true,
        loan_id: true,
        locked_rate: true,
        locked_at: true,
        expires_at: true,
      },
    }),
  ]);

  const pipelineValue = pipelineLoans.reduce(
    (sum, loan) => sum + (loan.loanAmount ?? 0),
    0
  );
  const hotLeads = leads.filter((lead) => (lead.score ?? 0) >= 80).length;
  const locksExpiringSoon = rateLocks.filter(
    (lock) => lock.expires_at <= threeDaysFromNow
  ).length;

  return (
    <main className="min-h-screen bg-slate-950 text-white p-6 space-y-10">
      <h1 className="text-4xl font-bold text-[#3CF46B]">
        Loan Officer Command Center
      </h1>

      <section className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card title="Pipeline Value" value={`$${pipelineValue.toLocaleString()}`} />
        <Card title="Hot Leads" value={hotLeads} />
        <Card title="Open Tasks" value={tasks.length} />
        <Card title="Locks Expiring (3d)" value={locksExpiringSoon} />
      </section>

      <Section title="Open Tasks">
        {tasks.length === 0 && <Empty label="No open tasks assigned to you." />}
        {tasks.map((task) => (
          <Row
            key={task.id}
            primary={task.title}
            secondary={`Created ${task.createdAt.toLocaleDateString()}`}
            right={task.status}
          />
        ))}
      </Section>

      <Section title="Priority Leads">
        {leads.length === 0 && <Empty label="No active leads assigned to you." />}
        {leads.map((item) => (
          <Row
            key={item.id}
            primary={item.lead.name}
            secondary={item.lead.email || item.lead.phone || item.lead.source || "No contact details"}
            right={`Score: ${item.score ?? "—"}`}
          />
        ))}
      </Section>

      <Section title="Assigned Application Pipeline">
        {pipelineLoans.length === 0 && <Empty label="No applications assigned to you." />}
        {pipelineLoans.map((loan) => (
          <Row
            key={loan.id}
            primary={`${loan.borrower?.fullName || loan.borrower?.email || "Borrower"} — $${(loan.loanAmount ?? 0).toLocaleString()}`}
            secondary={`Status: ${loan.status} | Milestone: ${loan.milestone}`}
            right={loan.createdAt.toLocaleDateString()}
          />
        ))}
      </Section>

      <Section title="Rate Locks Expiring Soon">
        {rateLocks.length === 0 && <Empty label="No upcoming rate-lock expirations." />}
        {rateLocks.map((lock) => (
          <Row
            key={lock.id}
            primary={`Loan ${lock.loan_id} — ${lock.locked_rate.toFixed(3)}%`}
            secondary={`Locked: ${lock.locked_at.toLocaleDateString()}`}
            right={`Expires: ${lock.expires_at.toLocaleDateString()}`}
          />
        ))}
      </Section>
    </main>
  );
}

function Card({ title, value }: { title: string; value: string | number }) {
  return (
    <div className="bg-neutral-900 border border-neutral-700 rounded-xl p-6">
      <h3 className="text-lg font-semibold text-slate-300">{title}</h3>
      <p className="text-3xl font-bold mt-2">{value}</p>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-4">
      <h2 className="text-2xl font-bold text-[#3CF46B]">{title}</h2>
      <div className="bg-neutral-900 border border-neutral-700 rounded-xl p-4 space-y-2">
        {children}
      </div>
    </section>
  );
}

function Row({
  primary,
  secondary,
  right,
}: {
  primary: string;
  secondary?: string | null;
  right?: string | number | null;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-2 border-b border-neutral-800 last:border-b-0">
      <div className="min-w-0">
        <p className="text-sm font-semibold">{primary}</p>
        {secondary && <p className="text-xs text-slate-400 mt-1">{secondary}</p>}
      </div>
      {right != null && (
        <p className="text-xs text-slate-300 whitespace-nowrap">{right}</p>
      )}
    </div>
  );
}

function Empty({ label }: { label: string }) {
  return <p className="text-xs text-slate-400">{label}</p>;
}
