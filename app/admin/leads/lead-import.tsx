"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";

interface ImportResponse {
  success?: boolean;
  count?: number;
  message?: string;
  error?: string;
  invalidRows?: number;
  rowErrors?: Array<{
    row: number;
    error: string;
  }>;
}

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const MAX_ROWS = 25000;

export default function LeadImport() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState<ImportResponse | null>(null);

  function handleFileChange(selected: File | null) {
    setResult(null);

    if (!selected) {
      setFile(null);
      return;
    }

    if (selected.size > MAX_FILE_SIZE) {
      setFile(null);

      if (inputRef.current) {
        inputRef.current.value = "";
      }

      setResult({
        success: false,
        error: "The selected file exceeds the 5 MB upload limit.",
      });
      return;
    }

    const extension = selected.name.split(".").pop()?.toLowerCase();

    if (!extension || !["xlsx", "xls", "csv"].includes(extension)) {
      setFile(null);

      if (inputRef.current) {
        inputRef.current.value = "";
      }

      setResult({
        success: false,
        error: "Unsupported file type. Please select an XLSX, XLS, or CSV file.",
      });
      return;
    }

    setFile(selected);
  }

  async function handleUpload() {
    if (!file || uploading) return;

    setUploading(true);
    setResult(null);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch("/api/leads/import", {
        method: "POST",
        body: formData,
      });

      const data = (await response.json()) as ImportResponse;

      if (!response.ok) {
        setResult({
          ...data,
          success: false,
          error: data.error ?? "The file could not be imported.",
        });
        return;
      }

      setResult(data);

      if (data.success) {
        setFile(null);

        if (inputRef.current) {
          inputRef.current.value = "";
        }

        router.refresh();
      }
    } catch {
      setResult({
        success: false,
        error: "Unable to reach the server. Please try again.",
      });
    } finally {
      setUploading(false);
    }
  }

  return (
    <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <div>
        <h2 className="text-lg font-semibold text-gray-900">
          Import leads
        </h2>

        <p className="mt-1 text-sm text-gray-600">
          Upload an Excel workbook or CSV file to add leads to GenXBaby.
        </p>
      </div>

      <div className="mt-4 rounded-lg bg-gray-50 p-3">
        <p className="text-sm font-medium text-gray-800">
          Import requirements
        </p>

        <ul className="mt-2 space-y-1 text-sm text-gray-600">
          <li>Supported formats: XLSX, XLS, CSV</li>
          <li>Maximum file size: 5 MB</li>
          <li>Maximum records per import: {MAX_ROWS.toLocaleString("en-US")}</li>
          <li>Invalid rows are reported without importing them.</li>
        </ul>
      </div>

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <input
          ref={inputRef}
          type="file"
          accept=".xlsx,.xls,.csv"
          disabled={uploading}
          onChange={(event) => {
            handleFileChange(event.target.files?.[0] ?? null);
          }}
          className="block w-full rounded-lg border border-gray-300 p-2 text-sm text-gray-700 file:mr-4 file:rounded-md file:border-0 file:bg-gray-100 file:px-3 file:py-2 file:text-sm file:font-medium"
        />

        <button
          type="button"
          onClick={handleUpload}
          disabled={!file || uploading}
          className="rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {uploading ? "Importing..." : "Import leads"}
        </button>
      </div>

      {file && (
        <div className="mt-2 text-sm text-gray-600">
          <p>Selected: {file.name}</p>
          <p>
            File size: {(file.size / (1024 * 1024)).toFixed(2)} MB
          </p>
        </div>
      )}

      {result && (
        <div
          className={`mt-4 rounded-lg border p-4 ${
            result.success
              ? "border-emerald-200 bg-emerald-50"
              : "border-red-200 bg-red-50"
          }`}
          role="status"
          aria-live="polite"
        >
          {result.success ? (
            <>
              <p className="font-semibold text-emerald-800">
                Import successful
              </p>

              <p className="mt-1 text-sm text-emerald-700">
                {result.message ?? `${result.count ?? 0} leads imported.`}
              </p>
            </>
          ) : (
            <>
              <p className="font-semibold text-red-800">
                Import unsuccessful
              </p>

              <p className="mt-1 text-sm text-red-700">
                {result.error ?? "The file could not be imported."}
              </p>

              {result.rowErrors && result.rowErrors.length > 0 && (
                <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-red-700">
                  {result.rowErrors.map((item, index) => (
                    <li key={`${item.row}-${index}`}>
                      Row {item.row}: {item.error}
                    </li>
                  ))}
                </ul>
              )}

              {typeof result.invalidRows === "number" &&
                result.invalidRows > (result.rowErrors?.length ?? 0) && (
                  <p className="mt-2 text-xs text-red-700">
                    {result.invalidRows -
                      (result.rowErrors?.length ?? 0)}{" "}
                    additional errors were not displayed.
                  </p>
                )}
            </>
          )}
        </div>
      )}
    </section>
  );
}