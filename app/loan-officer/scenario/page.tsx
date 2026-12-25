"use client";

import { useState, type FormEvent } from "react";

type ScenarioResponse = {
  result?: {
    final_rate?: number;
  };
  error?: string;
};

export default function LoanOfficerScenarioPricing() {
  const [result, setResult] = useState<ScenarioResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setResult(null);

    try {
      const formData = new FormData(event.currentTarget);

      const response = await fetch("/scenario-pricing/run", {
        method: "POST",
        body: formData,
        cache: "no-store",
      });

      const data = (await response.json()) as ScenarioResponse;

      if (!response.ok) {
        throw new Error(data.error ?? "Unable to price this scenario.");
      }

      if (
        typeof data.result?.final_rate !== "number" ||
        !Number.isFinite(data.result.final_rate)
      ) {
        throw new Error("The pricing service did not return a valid final rate.");
      }

      setResult(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to price this scenario."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-950 text-white p-6 space-y-8">
      <h1 className="text-3xl font-bold text-[#3CF46B]">
        Scenario Pricing
      </h1>

      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-neutral-900 p-6 rounded-xl"
      >
        <Input label="Credit Score" name="creditScore" type="number" min="300" max="850" />
        <Input label="LTV (%)" name="ltv" type="number" step="0.01" min="0.01" max="100" />
        <Input label="Loan Amount ($)" name="loanAmount" type="number" min="1" />
        <Input label="Product" name="product" defaultValue="conventional" />
        <Input label="Term (years)" name="term" type="number" defaultValue="30" />

        <Select
          label="Occupancy"
          name="occupancy"
          options={[
            ["primary", "Primary residence"],
            ["second_home", "Second home"],
            ["investment", "Investment"],
          ]}
        />

        <Select
          label="Loan Purpose"
          name="purpose"
          options={[
            ["purchase", "Purchase"],
            ["refinance", "Rate and term refinance"],
            ["cash-out", "Cash-out refinance"],
            ["delayed financing", "Delayed financing"],
          ]}
        />

        <button
          type="submit"
          disabled={loading}
          className="md:col-span-2 w-full px-6 py-3 bg-[#3CF46B] text-black font-semibold rounded-lg disabled:opacity-50"
        >
          {loading ? "Pricing Scenario..." : "Run Scenario"}
        </button>
      </form>

      {error && (
        <p role="alert" className="text-red-400">{error}</p>
      )}

      {typeof result?.result?.final_rate === "number" && (
        <section className="bg-neutral-900 p-6 rounded-xl border border-neutral-700 space-y-3">
          <h2 className="text-xl font-bold text-[#3CF46B]">
            Approved Scenario Rate
          </h2>
          <p className="text-3xl font-bold">
            {result.result.final_rate.toFixed(3)}%
          </p>
          <p className="text-sm text-slate-400">
            Final compiled rate returned by the pricing engine.
          </p>
        </section>
      )}
    </main>
  );
}

function Input({
  label,
  name,
  type = "text",
  step,
  min,
  max,
  defaultValue,
}: {
  label: string;
  name: string;
  type?: string;
  step?: string;
  min?: string;
  max?: string;
  defaultValue?: string;
}) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={name} className="text-sm text-slate-400">{label}</label>
      <input
        id={name}
        type={type}
        name={name}
        step={step}
        min={min}
        max={max}
        defaultValue={defaultValue}
        required
        className="bg-slate-800 text-white px-3 py-2 rounded-md"
      />
    </div>
  );
}

function Select({
  label,
  name,
  options,
}: {
  label: string;
  name: string;
  options: [string, string][];
}) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={name} className="text-sm text-slate-400">{label}</label>
      <select
        id={name}
        name={name}
        required
        defaultValue={options[0][0]}
        className="bg-slate-800 text-white px-3 py-2 rounded-md"
      >
        {options.map(([value, text]) => (
          <option key={value} value={value}>{text}</option>
        ))}
      </select>
    </div>
  );
}