import { auth } from "@/lib/auth";
import { getPrisma } from "@/lib/db/prisma";
import { getPrivateDocumentSignedUrl } from "@/lib/storage/private-documents";

export default async function BorrowerDocumentsPage() {
const session = await auth();

if (!session || session.role !== "BORROWER" || !session.borrowerId) {
return <div className="p-6 text-white">Unauthorized</div>;
}

const prisma = await getPrisma();

const borrower = await prisma.borrower.findUnique({
where: { id: session.borrowerId },
include: {
borrowerDocuments: {
orderBy: { uploadedAt: "desc" },
},
applications: {
orderBy: { createdAt: "desc" },
include: {
documents: { orderBy: { createdAt: "desc" } },
documentRequirements: { orderBy: { createdAt: "desc" } },
},
},
},
});

if (!borrower) {
return <div className="p-6 text-white">Borrower record not found.</div>;
}

const requirements = borrower.applications.flatMap(
(application) => application.documentRequirements
);

const applicationDocuments = borrower.applications.flatMap(
(application) => application.documents
);

const borrowerDocuments = await Promise.all(
borrower.borrowerDocuments.map(async (document) => ({
...document,
viewUrl: await getPrivateDocumentSignedUrl(document.fileUrl),
}))
);

return (
<div className="space-y-8 text-white">
<h1 className="text-4xl font-bold">Documents</h1>

<section className="bg-slate-800/60 p-6 rounded-xl border border-slate-700">
<h2 className="text-xl font-semibold mb-4">Required Documents</h2>

{requirements.length === 0 ? (
<p className="text-slate-400">
No document requirements have been recorded.
</p>
) : (
<ul className="space-y-3">
{requirements.map((item) => (
<li
                key={item.id}
                className="flex flex-wrap justify-between gap-2 border-b border-slate-700 pb-3"
              >
<div>
<p className="font-medium">{item.label}</p>
{item.reason && (
<p className="text-sm text-slate-400">{item.reason}</p>
)}
</div>
<span
className={
item.satisfied ? "text-emerald-400" : "text-amber-300"
}
>
{item.satisfied ? "Satisfied" : "Outstanding"}
</span>
</li>
))}
</ul>
)}
</section>

<section className="bg-slate-800/60 p-6 rounded-xl border border-slate-700">
<h2 className="text-xl font-semibold mb-4">Uploaded Documents</h2>

{borrowerDocuments.length === 0 &&
applicationDocuments.length === 0 ? (
<p className="text-slate-400">
No uploaded documents are currently recorded.
</p>
) : (
<div className="space-y-4">
{borrowerDocuments.map((document) => (
<div
                key={document.id}
                className="flex flex-wrap justify-between gap-3 border-b border-slate-700 pb-3"
              >
<div>
<p className="font-medium">{document.type}</p>
<p className="text-sm text-slate-400">
Uploaded {document.uploadedAt.toLocaleString()}
</p>
{document.notes && (
<p className="text-sm text-slate-400">{document.notes}</p>
)}
</div>
{document.viewUrl ? (
<a
                    href={document.viewUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-emerald-400 hover:text-emerald-300"
                  >
View document
</a>
) : (
<span className="text-sm text-slate-400">
Secure viewing unavailable
</span>
)}
</div>
))}

{applicationDocuments.map((document) => (
<div
                key={document.id}
                className="flex flex-wrap justify-between gap-3 border-b border-slate-700 pb-3"
              >
<div>
<p className="font-medium">{document.type}</p>
<p className="text-sm text-slate-400">
Added {document.createdAt.toLocaleString()}
</p>
</div>
<span className="text-sm text-slate-400">
Existing document — secure retrieval needs migration
</span>
</div>
))}
</div>
)}
</section>
</div>
);
}