"use client";

import { Suspense } from "react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

function ReviewForm() {
  const router = useRouter();
  const [form, setForm] = useState<any>({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [formLoaded, setFormLoaded] = useState(false);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    try {
      const saved = localStorage.getItem("1003");
      if (!saved) throw new Error("No saved application was found. Return to your application and try again.");
      const parsed = JSON.parse(saved);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("Saved application data is invalid.");
      setForm(parsed);
    } catch (err) {
      console.error(err);
      setLoadError(err instanceof Error ? err.message : "Unable to load your saved application.");
    } finally {
      setFormLoaded(true);
    }
  }, []);

  function edit(path: string) {
    router.push(`/borrower-app/application/${path}`);
  }

  function employmentTypeLabel(value: string) {
    const labels: Record<string, string> = {
      W2: "W-2 Employee",
      SELF_EMPLOYED: "Self-Employed",
      CONTRACTOR: "1099 Contractor",
      GIG_WORKER: "Gig Worker",
      MILITARY: "Military",
    };

    return labels[value] || value || "";
  }
  async function submit() {
    if (!formLoaded || loadError) return;
    const allowedEmploymentTypes = ["W2", "SELF_EMPLOYED", "CONTRACTOR", "GIG_WORKER", "MILITARY"];
    if (!allowedEmploymentTypes.includes(form.employmentType)) {
      setError("Select an employment type before submitting your application.");
      return;
    }
    setSubmitting(true);
    setError("");

    try {
      const res = await fetch("/api/borrower-app/application/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      const json = await res.json();

      if (!json.success) {
        setError(json.error || "Application submission failed");
        setSubmitting(false);
        return;
      }

      if (!json.applicationId || !json.underwritingCaseId) {
        throw new Error("Submission succeeded but the application identifiers were not returned.");
      }

      localStorage.removeItem("1003");
      router.push(
        `/borrower-app/application/${encodeURIComponent(json.applicationId)}/success?applicationId=${encodeURIComponent(json.applicationId)}&uwId=${encodeURIComponent(json.underwritingCaseId)}`
      );
    } catch (err) {
      console.error(err);
      setError("Unexpected error submitting application.");
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-black text-white p-8 space-y-10">
      <h1 className="text-3xl font-bold text-[#3CF46B]">Review Your Application</h1>

      <p className="text-slate-400">
        Please review all information below. If anything needs correction, click the edit button for that section.
      </p>

      {/* SECTION COMPONENT */}
      <ReviewSection
        title="Loan & Property Information"
        onEdit={() => edit("start")}
        fields={[
          ["Loan Amount", form.loanAmount],
          ["Loan Purpose", form.loanPurpose],
          ["Property Address", form.propertyAddress],
          ["City", form.propertyCity],
          ["State", form.propertyState],
          ["ZIP", form.propertyZip],
          ["County", form.propertyCounty],
          ["Units", form.units],
          ["Occupancy", form.occupancy],
          ["Property Type", form.propertyType],
        ]}
      />

      <ReviewSection
        title="Borrower Information"
        onEdit={() => edit("borrower")}
        fields={[
          ["Name", `${form.firstName || ""} ${form.middleName || ""} ${form.lastName || ""}`],
          ["Alternate Names", form.altNames],
          ["SSN", form.ssn ? "•••••••••" : ""],
          ["Date of Birth", form.dob],
          ["Citizenship", form.citizenship],
          ["Email", form.email],
          ["Home Phone", form.homePhone],
          ["Cell Phone", form.cellPhone],
          ["Work Phone", form.workPhone],
        ]}
      />

      <ReviewSection
        title="Employment & Income"
        onEdit={() => edit("employment")}
        fields={[
          ["Employment Type", employmentTypeLabel(form.employmentType)],
          ["Employer Name", form.empName],
          ["Position", form.empTitle],
          ["Start Date", form.empStart],
          ["Years in Line of Work", form.empYears],
          ["Months in Line of Work", form.empMonths],
          ["Ownership Share", form.employmentType === "SELF_EMPLOYED" ? form.empOwnership : ""],
          ["Base Income ($/month)", form.empBase],
          ["Overtime ($/month)", form.empOvertime],
          ["Bonus ($/month)", form.empBonus],
          ["Commission ($/month)", form.empCommission],
          ["Other Employment Income ($/month)", form.empOther],
          ["Military Entitlements ($/month)", form.empMilitary],
          ...(form.hasAdditionalEmployment ? [
            ["Additional Employment Type", employmentTypeLabel(form.addEmpType)],
            ["Additional Employer", form.addEmpName],
            ["Additional Position", form.addEmpTitle],
            ["Additional Start Date", form.addEmpStart],
            ["Additional Base Income ($/month)", form.addEmpBase],
          ] : []),
          ...(form.hasPrevEmployment ? [
            ["Previous Employment Type", employmentTypeLabel(form.prevEmpType)],
            ["Previous Employer", form.prevEmpName],
            ["Previous Position", form.prevEmpTitle],
            ["Previous Start Date", form.prevEmpStart],
            ["Previous End Date", form.prevEmpEnd],
            ["Previous Gross Monthly Income", form.prevEmpIncome],
          ] : []),
          ...(form.hasOtherIncome ? [
            ["Other Income Source", form.otherIncomeSource],
            ["Other Source Monthly Income", form.otherIncomeAmount],
          ] : []),
        ]}
      />

      <ReviewSection
        title="Assets & Liabilities"
        onEdit={() => edit("assets")}
        fields={[
          ["Accounts", form.accounts?.length || 0],
          ["Other Assets", form.otherAssets?.length || 0],
          ["Liabilities", form.liabilities?.length || 0],
          ["Other Expenses", form.otherExpenses?.length || 0],
        ]}
      />

      <ReviewSection
        title="Real Estate Owned"
        onEdit={() => edit("real-estate")}
        fields={[
          ["Owns Real Estate", form.noRealEstate ? "No" : "Yes"],
          ["Properties Count", form.properties?.length || 0],
        ]}
      />

      <ReviewSection
        title="Declarations"
        onEdit={() => edit("declarations")}
        fields={[
          ["Occupy Property", form.decOccupy ? "Yes" : "No"],
          ["Undisclosed Funds", form.decUndisclosedFunds ? "Yes" : "No"],
          ["Judgments", form.decJudgments ? "Yes" : "No"],
          ["Federal Debt", form.decFederalDebt ? "Yes" : "No"],
          ["Foreclosure", form.decForeclosure ? "Yes" : "No"],
          ["Bankruptcy", form.decBankruptcy ? "Yes" : "No"],
          ["Bankruptcy Type", form.decBankruptcyType],
        ]}
      />

      <ReviewSection
        title="Military Service"
        onEdit={() => edit("military")}
        fields={[
          ["Military Service", form.militaryService ? "Yes" : "No"],
          ["Active Duty", form.militaryActiveDuty ? "Yes" : "No"],
          ["Expiration Date", form.militaryExpiration],
          ["Retired / Discharged", form.militaryRetired ? "Yes" : "No"],
          ["Reserve / Guard", form.militaryReserve ? "Yes" : "No"],
          ["Surviving Spouse", form.militarySurvivingSpouse ? "Yes" : "No"],
        ]}
      />

      <ReviewSection
        title="Demographic Information"
        onEdit={() => edit("demographics")}
        fields={[
          ["Ethnicity", form.ethnicity],
          ["Ethnicity Sub", form.ethnicitySub],
          ["Sex", form.sex],
          ["Race", form.race],
          ["Race Sub", form.raceAsianSub || form.racePacificSub],
          ["Method Provided", form.demographicMethod],
        ]}
      />

      {(loadError || error) && <p className="text-red-500">{loadError || error}</p>}

      <button
        onClick={submit}
        disabled={submitting || !formLoaded || !!loadError}
        className="bg-[#3CF46B] text-black px-6 py-4 rounded-lg font-bold text-lg hover:bg-[#32d05f] transition"
      >
        {!formLoaded ? "Loading Application..." : submitting ? "Submitting..." : "Submit Application"}
      </button>
    </div>
  );
}

function ReviewSection({ title, fields, onEdit }: any) {
  return (
    <section className="bg-neutral-900 p-6 rounded-xl border border-neutral-700 space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-semibold text-[#3CF46B]">{title}</h2>
        <button
          onClick={onEdit}
          className="text-black bg-[#3CF46B] px-3 py-1 rounded-md font-semibold"
        >
          Edit
        </button>
      </div>

      <div className="space-y-2">
        {fields.map(([label, value]: any, idx: number) => (
          <p key={idx} className="text-slate-300">
            <span className="font-semibold">{label}:</span>{" "}
            {value !== undefined && value !== "" ? value.toString() : "â€”"}
          </p>
        ))}
      </div>
    </section>
  );
}

export default function ReviewPage() {
  return (
    <Suspense fallback={<div className="text-white p-8">Loading...</div>}>
      <ReviewForm />
    </Suspense>
  );
}

