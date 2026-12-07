"use client";

import { useParams } from "next/navigation";

export default function SuccessPage() {
  const routeParams = useParams<{ applicationId: string }>();

  const applicationId = routeParams.applicationId;

  return (
    <main className="min-h-screen bg-slate-950 text-white p-10">
      <div className="max-w-3xl mx-auto space-y-10">
        <section className="text-center">
          <h1 className="text-4xl font-bold mb-2">Application Submitted</h1>
          <p className="text-slate-400">
            Your mortgage application has been successfully submitted.
          </p>
        </section>

        <section className="border border-slate-800 rounded p-6 space-y-2">
          <h2 className="text-xl font-semibold">Submission Details</h2>
          <p><strong>Application ID:</strong> {applicationId}</p>

        </section>

        <section className="border border-slate-800 rounded p-6 space-y-4">
          <h2 className="text-xl font-semibold">Submission Status</h2>
          <ul className="space-y-2 text-slate-300">
            <li>&#10003; Application submitted successfully</li>
            <li>&#10003; Borrower information recorded</li>
            <li>&#10003; Application received and awaiting underwriting intake</li>
            <li>Awaiting underwriter review</li>
          </ul>
        </section>

        <section className="border border-slate-800 rounded p-6 space-y-4">
          <h2 className="text-xl font-semibold">Next Steps</h2>
          <ul className="space-y-2 text-slate-300">
            <li>Upload any requested documents.</li>
            <li>Watch for underwriting updates.</li>
            <li>Respond to requests from your loan officer.</li>
          </ul>
        </section>

      </div>
    </main>
  );
}
