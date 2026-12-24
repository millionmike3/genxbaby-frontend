"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type Requirement = {
  id: string;
  applicationId: string;
  type: string;
  label: string;
  reason: string | null;
  satisfied: boolean;
};

type ApplicationOption = {
  id: string;
  createdAt: string;
};

const DOCUMENT_TYPES = [
  ["identity", "Identity document"],
  ["income", "Income document"],
  ["paystub", "Pay stub"],
  ["w2", "W-2"],
  ["tax_return", "Tax return"],
  ["bank_statement", "Bank statement"],
  ["asset", "Asset document"],
  ["insurance", "Insurance document"],
  ["purchase_contract", "Purchase contract"],
  ["other", "Other document"],
];

export default function DocumentUpload({
  requirements,
  applications,
}: {
  requirements: Requirement[];
  applications: ApplicationOption[];
}) {
  const router = useRouter();

  const [files, setFiles] = useState<Record<string, File | null>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Record<string, string>>({});

  const [applicationId, setApplicationId] = useState(applications[0]?.id ?? "");
  const [documentType, setDocumentType] = useState("identity");
  const [generalFile, setGeneralFile] = useState<File | null>(null);
  const [generalBusy, setGeneralBusy] = useState(false);
  const [generalFeedback, setGeneralFeedback] = useState("");

  const outstanding = requirements.filter((item) => !item.satisfied);

  async function uploadRequirement(requirement: Requirement) {
    const file = files[requirement.id];

    if (!file) {
      setFeedback((current) => ({
        ...current,
        [requirement.id]: "Choose a file before uploading.",
      }));
      return;
    }

    setBusyId(requirement.id);
    setFeedback((current) => ({ ...current, [requirement.id]: "" }));

    try {
      const form = new FormData();
      form.append("file", file);
      form.append("docId", requirement.id);
      form.append("applicationId", requirement.applicationId);

      const response = await fetch("/api/documents/upload", {
        method: "POST",
        body: form,
      });
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.error || "Document upload failed.");
      }

      setFeedback((current) => ({
        ...current,
        [requirement.id]: "Upload successful.",
      }));
      setFiles((current) => ({ ...current, [requirement.id]: null }));
      router.refresh();
    } catch (error) {
      setFeedback((current) => ({
        ...current,
        [requirement.id]:
          error instanceof Error ? error.message : "Document upload failed.",
      }));
    } finally {
      setBusyId(null);
    }
  }

  async function uploadGeneralDocument() {
    if (!applicationId || !generalFile) {
      setGeneralFeedback("Choose an application and a file first.");
      return;
    }

    setGeneralBusy(true);
    setGeneralFeedback("");

    try {
      const form = new FormData();
      form.append("file", generalFile);
      form.append("applicationId", applicationId);
      form.append("documentType", documentType);

      const response = await fetch("/api/documents/upload/general", {
        method: "POST",
        body: form,
      });
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.error || "Document upload failed.");
      }

      setGeneralFeedback("Document uploaded successfully.");
      setGeneralFile(null);
      router.refresh();
    } catch (error) {
      setGeneralFeedback(
        error instanceof Error ? error.message : "Document upload failed."
      );
    } finally {
      setGeneralBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-lg border border-slate-700 p-4 space-y-3">
        <h3 className="font-semibold text-white">Upload a document</h3>
        <p className="text-sm text-slate-400">
          Upload a document for one of your applications, even if it is not
          currently listed as a requirement. This does not automatically
          satisfy or change any document requirement.
        </p>

        {applications.length === 0 ? (
          <p className="text-amber-300">
            You need an existing application before you can upload a document.
          </p>
        ) : (
          <>
            <label className="block space-y-1 text-sm text-slate-300">
              <span>Application</span>
              <select
                value={applicationId}
                onChange={(event) => setApplicationId(event.target.value)}
                disabled={generalBusy}
                className="w-full rounded-md border border-slate-600 bg-slate-900 p-2 text-white"
              >
                {applications.map((application, index) => (
                  <option key={application.id} value={application.id}>
                    Application {index + 1} —{" "}
                    {new Date(application.createdAt).toLocaleDateString()}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1 text-sm text-slate-300">
              <span>Document type</span>
              <select
                value={documentType}
                onChange={(event) => setDocumentType(event.target.value)}
                disabled={generalBusy}
                className="w-full rounded-md border border-slate-600 bg-slate-900 p-2 text-white"
              >
                {DOCUMENT_TYPES.map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </label>

            <label className="block space-y-1 text-sm text-slate-300">
              <span>Select file (PDF, JPG, or PNG; maximum 10 MB)</span>
              <input
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                disabled={generalBusy}
                onChange={(event) =>
                  setGeneralFile(event.target.files?.[0] ?? null)
                }
                className="block w-full text-sm text-slate-300 file:mr-3 file:rounded-md file:border-0 file:bg-slate-700 file:px-3 file:py-2 file:text-white"
              />
            </label>

            <button
              type="button"
              onClick={uploadGeneralDocument}
              disabled={!generalFile || !applicationId || generalBusy || busyId !== null}
              className="rounded-md bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {generalBusy ? "Uploading..." : "Upload document"}
            </button>

            {generalFeedback && (
              <p role="status" className="text-sm text-emerald-400">
                {generalFeedback}
              </p>
            )}
          </>
        )}
      </div>

      {outstanding.length > 0 && (
        <div className="space-y-4">
          <h3 className="font-semibold text-white">Outstanding requirements</h3>
          {outstanding.map((item) => (
            <div key={item.id} className="rounded-lg border border-slate-700 p-4 space-y-3">
              <div>
                <p className="font-medium text-white">{item.label}</p>
                {item.reason && (
                  <p className="text-sm text-slate-400">{item.reason}</p>
                )}
              </div>

              <input
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                disabled={busyId === item.id}
                onChange={(event) => {
                  setFiles((current) => ({
                    ...current,
                    [item.id]: event.target.files?.[0] ?? null,
                  }));
                  setFeedback((current) => ({ ...current, [item.id]: "" }));
                }}
                className="block w-full text-sm text-slate-300 file:mr-3 file:rounded-md file:border-0 file:bg-slate-700 file:px-3 file:py-2 file:text-white"
              />

              <button
                type="button"
                disabled={!files[item.id] || busyId !== null || generalBusy}
                onClick={() => uploadRequirement(item)}
                className="rounded-md bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {busyId === item.id ? "Uploading..." : "Upload for this requirement"}
              </button>

              {feedback[item.id] && (
                <p role="status" className="text-sm text-emerald-400">
                  {feedback[item.id]}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
