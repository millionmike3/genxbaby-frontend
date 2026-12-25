import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { getPrisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function BorrowerHomePage() {
  const session = await getSession();

  if (!session) redirect("/login");

  if (session.role !== "BORROWER" || !session.borrowerId) {
    redirect("/login");
  }

  const prisma = await getPrisma();

  const borrower = await prisma.borrower.findUnique({
    where: { id: session.borrowerId },
    include: {
      applications: {
        orderBy: { createdAt: "desc" },
        take: 1,
        include: {
          documentRequirements: {
            orderBy: { createdAt: "desc" },
          },
          BorrowerDocument: {
            orderBy: { uploadedAt: "desc" },
          },
          borrowerMessages: {
            orderBy: { createdAt: "desc" },
            take: 5,
          },
          pricingResults: {
            orderBy: { createdAt: "desc" },
            take: 1,
          },
          rateLocks: {
            orderBy: { locked_at: "desc" },
            take: 1,
          },
          underwriting: true,
        },
      },
      borrowerMessages: {
        orderBy: { createdAt: "desc" },
        take: 5,
      },
    },
  });

  if (!borrower) {
    redirect("/login");
  }

  const application = borrower.applications[0] ?? null;

  const requirements = application?.documentRequirements ?? [];
  const uploadedDocuments = application?.BorrowerDocument ?? [];

  const requiredDocuments = requirements.filter((doc) => doc.required);
  const completedDocuments = requiredDocuments.filter(
    (doc) => doc.satisfied
  );
  const pendingDocuments = requiredDocuments.filter(
    (doc) => !doc.satisfied
  );

  const progressPercent =
    requiredDocuments.length === 0
      ? 0
      : Math.round(
          (completedDocuments.length / requiredDocuments.length) * 100
        );

  const pricingResult = application?.pricingResults[0] ?? null;
  const underwriting = application?.underwriting ?? null;
  const rateLock = application?.rateLocks[0] ?? null;

  const finalRate =
    pricingResult?.finalRate ??
    underwriting?.finalRate ??
    application?.noteRate ??
    null;

  const messages =
    application?.borrowerMessages.length
      ? application.borrowerMessages
      : borrower.borrowerMessages;

  const retentionMessage = getRetentionMessage(
    application?.status ?? null,
    borrower.firstName,
    finalRate,
    rateLock?.expires_at ?? null
  );

  return (
    <main className="min-h-screen bg-slate-950 text-white p-6 space-y-8">
      <header>
        <p className="text-sm text-slate-400 mb-2">
          BORROWER PORTAL
        </p>

        <h1 className="text-3xl md:text-4xl font-bold text-[#3CF46B]">
          Welcome Back, {borrower.firstName}
        </h1>

        <p className="text-slate-400 mt-2">
          Your mortgage application and document progress.
        </p>
      </header>

      {!application ? (
        <section className="bg-neutral-900 border border-neutral-700 rounded-xl p-6">
          <h2 className="text-xl font-semibold text-[#3CF46B]">
            No Application Found
          </h2>
          <p className="text-slate-300 mt-2">
            Your borrower profile is available, but there is no mortgage
            application associated with it yet.
          </p>
        </section>
      ) : (
        <>
          <section>
            <h2 className="text-xl font-bold text-[#3CF46B] mb-4">
              Loan Summary
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card
                title="Loan Amount"
                value={formatCurrency(application.loanAmount)}
              />

              <Card
                title="Current Rate"
                value={formatRate(finalRate)}
              />

              <Card
                title="Loan Status"
                value={application.status}
              />
            </div>
          </section>

          <section className="bg-neutral-900 border border-neutral-700 rounded-xl p-6">
            <h2 className="text-xl font-bold text-[#3CF46B] mb-4">
              Your Progress
            </h2>

            <p className="text-sm text-slate-300 mb-2">
              {progressPercent}% of required documents satisfied
            </p>

            <div
              className="w-full bg-slate-800 rounded-full h-3"
              role="progressbar"
              aria-valuenow={progressPercent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Required document completion"
            >
              <div
                className="bg-[#3CF46B] h-3 rounded-full transition-all"
                style={{ width: `${progressPercent}%` }}
              />
            </div>

            <p className="text-xs text-slate-400 mt-2">
              {completedDocuments.length} of {requiredDocuments.length}{" "}
              required documents satisfied
            </p>
          </section>

          <Section title="Required Documents">
            {requiredDocuments.length === 0 && (
              <Empty label="No document requirements have been assigned yet." />
            )}

            {pendingDocuments.map((doc) => (
              <Row
                key={doc.id}
                primary={doc.label}
                secondary={doc.reason ?? "Required document"}
                right="Pending"
              />
            ))}

            {completedDocuments.map((doc) => (
              <Row
                key={doc.id}
                primary={doc.label}
                secondary="Requirement satisfied"
                right="Complete"
              />
            ))}
          </Section>

          <Section title="Uploaded Documents">
            {uploadedDocuments.length === 0 && (
              <Empty label="No documents have been uploaded to this application yet." />
            )}

            {uploadedDocuments.map((doc) => (
              <Row
                key={doc.id}
                primary={doc.type}
                secondary={doc.status}
                right={new Date(doc.uploadedAt).toLocaleDateString()}
              />
            ))}
          </Section>

          <Section title="Pricing Summary">
            <Row
              primary="Final Rate"
              secondary={
                pricingResult
                  ? "Latest pricing result"
                  : underwriting?.finalRate != null
                    ? "Underwriting rate"
                    : "Application note rate"
              }
              right={formatRate(finalRate)}
            />

            {underwriting?.llpa != null && (
              <Row
                primary="LLPA"
                right={`${underwriting.llpa.toFixed(3)}%`}
              />
            )}

            {underwriting?.investorDecision && (
              <Row
                primary="Investor Decision"
                right={underwriting.investorDecision}
              />
            )}
          </Section>

          <Section title="Rate Lock">
            {rateLock ? (
              <>
                <Row
                  primary="Locked Rate"
                  secondary="Recorded rate lock"
                  right={formatRate(rateLock.locked_rate)}
                />

                <Row
                  primary="Lock Expiration"
                  right={new Date(
                    rateLock.expires_at
                  ).toLocaleDateString()}
                />
              </>
            ) : (
              <Empty label="Your application does not currently have a recorded rate lock." />
            )}
          </Section>
        </>
      )}

      <Section title="Messages From Your Loan Officer">
        {messages.length === 0 && (
          <Empty label="No messages yet." />
        )}

        {messages.map((message) => (
          <Row
            key={message.id}
            primary={message.subject ?? "Message"}
            secondary={message.message}
            right={new Date(message.createdAt).toLocaleDateString()}
          />
        ))}
      </Section>

      <Section title="Important Information">
        <div className="bg-neutral-900 border border-neutral-700 rounded-xl p-6 text-slate-300 text-sm whitespace-pre-line">
          {retentionMessage}
        </div>
      </Section>
    </main>
  );
}

function Card({
  title,
  value,
}: {
  title: string;
  value: ReactNode;
}) {
  return (
    <div className="bg-neutral-900 border border-neutral-700 rounded-xl p-6">
      <h3 className="text-sm font-semibold text-slate-300">
        {title}
      </h3>

      <p className="text-2xl font-bold mt-2 break-words">
        {value}
      </p>
    </div>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-4">
      <h2 className="text-xl font-bold text-[#3CF46B]">
        {title}
      </h2>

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
  primary: ReactNode;
  secondary?: ReactNode;
  right?: ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-3 border-b border-neutral-800 last:border-b-0">
      <div className="min-w-0">
        <p className="text-sm font-semibold">
          {primary}
        </p>

        {secondary != null && (
          <p className="text-xs text-slate-400 mt-1 break-words">
            {secondary}
          </p>
        )}
      </div>

      {right != null && (
        <p className="text-xs text-slate-300 text-right whitespace-nowrap">
          {right}
        </p>
      )}
    </div>
  );
}

function Empty({ label }: { label: string }) {
  return (
    <p className="text-xs text-slate-400 py-2">
      {label}
    </p>
  );
}

function formatCurrency(value: number | null | undefined): string {
  if (value == null) return "Not available";

  return value.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  });
}

function formatRate(value: number | null | undefined): string {
  if (value == null) return "Not available";

  return `${value.toFixed(3)}%`;
}

function getRetentionMessage(
  status: string | null,
  firstName: string,
  finalRate: number | null,
  lockExpiresAt: Date | null
): string {
  if (status === "APPROVED") {
    return `Congratulations, ${firstName}! Your loan application has been approved. Your Loan Officer will contact you with the next steps.`;
  }

  if (status === "IN_PROCESS") {
    return `You're doing great, ${firstName}! Your application is being reviewed. Please check your document requirements for anything still outstanding.`;
  }

  if (lockExpiresAt) {
    return `Your rate is recorded at ${formatRate(finalRate)}. Your rate lock expires on ${lockExpiresAt.toLocaleDateString()}.`;
  }

  return "If you have questions about your application, please contact your Loan Officer.";
}