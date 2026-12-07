import { auth } from "@/lib/auth";
import { getPrisma } from "@/lib/db/prisma";

export default async function BorrowerMessagesPage() {
  const session = await auth();

  if (!session || session.role !== "BORROWER" || !session.borrowerId) {
    return <div className="p-6 text-white">Unauthorized</div>;
  }

  const prisma = await getPrisma();

  const messages = await prisma.borrowerMessage.findMany({
    where: { borrowerId: session.borrowerId },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="space-y-8 text-white">
      <h1 className="text-4xl font-bold">Messages</h1>
      <p className="text-slate-300">
        Communications associated with your borrower account and loan
        applications.
      </p>

      <section className="bg-slate-800/60 p-6 rounded-xl border border-slate-700">
        {messages.length === 0 ? (
          <p className="text-slate-400">No messages have been recorded.</p>
        ) : (
          <div className="space-y-5">
            {messages.map((message) => (
              <article
                key={message.id}
                className="border-b border-slate-700 pb-5 last:border-0"
              >
                <div className="flex flex-wrap justify-between gap-2 mb-2">
                  <h2 className="font-semibold">
                    {message.subject ?? "Message"}
                  </h2>
                  <span className="text-xs text-slate-400">
                    {message.createdAt.toLocaleString()}
                  </span>
                </div>
                <p className="text-sm text-slate-400 mb-2">
                  From: {message.senderType}
                </p>
                <p className="text-slate-200 whitespace-pre-wrap">
                  {message.message}
                </p>
                <p className="text-xs text-slate-400 mt-3">
                  {message.read ? "Read" : "Unread"}
                </p>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}