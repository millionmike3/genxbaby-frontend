"use client";

import { useState, type FormEvent } from "react";

type PricingEngineResult = {
  base_rate: number;
  fico_ltv_adjustment: number;
  adjustment_source?: string;
  adjustments?: Record<string, unknown>;
  investor_adjustment: number;
  adjusted_rate: number;
  final_rate: number;
  investor: string;
  rate_type: string;
  inputs?: Record<string, unknown>;
  version?: number;
  pricing_model?: string;
};

type PricingResponse = {
  version?: number;
  result?: PricingEngineResult;
  error?: string;
  detail?: unknown;
};

const inputClass =
  "w-full rounded-md border border-slate-700 bg-slate-800 px-3 py-2 text-white outline-none focus:border-emerald-400";

const labelClass = "mb-1 text-sm text-slate-400";

function Rate({ value }: { value: number }) {
  return <>{value.toFixed(4)}%</>;
}

function AdjustmentValue({ value }: { value: unknown }) {
  if (typeof value === "number" && Number.isFinite(value)) {
    return <>{value > 0 ? "+" : ""}{value.toFixed(4)} percentage points</>;
  }

  if (typeof value === "string" || typeof value === "boolean") {
    return <>{String(value)}</>;
  }

  return <>{JSON.stringify(value)}</>;
}

export default function ScenarioPricingPage() {
  const [result, setResult] = useState<PricingEngineResult | null>(null);
  const [version, setVersion] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setResult(null);
    setVersion(null);
    setLoading(true);

    try {
      const formData = new FormData(e.currentTarget);

      const res = await fetch("/scenario-pricing/run", {
        method: "POST",
        body: formData,
      });

      const json = (await res.json()) as PricingResponse;

      if (!res.ok || json.error || json.detail) {
        const detailMessage =
          typeof json.detail === "string"
            ? json.detail
            : Array.isArray(json.detail)
              ? json.detail
                  .map((item) =>
                    typeof item === "object" &&
                    item !== null &&
                    "msg" in item
                      ? String(item.msg)
                      : String(item)
                  )
                  .join("; ")
              : undefined;

        setError(
          json.error ??
          detailMessage ??
          "Unable to run pricing scenario."
        );
        return;
      }

      const pricing = json.result;
      const requiredNumbers: (keyof PricingEngineResult)[] = [
        "base_rate",
        "fico_ltv_adjustment",
        "investor_adjustment",
        "adjusted_rate",
        "final_rate",
      ];

      if (
        !pricing ||
        requiredNumbers.some(
          (field) =>
            typeof pricing[field] !== "number" ||
            !Number.isFinite(pricing[field] as number)
        )
      ) {
        setError("The pricing engine returned an incomplete or invalid result.");
        return;
      }

      setResult(pricing);
      setVersion(json.version ?? pricing.version ?? null);
    } catch {
      setError("Unable to connect to the pricing service. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen space-y-8 bg-slate-950 p-6 text-white">
      <header>
        <h1 className="text-3xl font-bold text-emerald-400">
          Scenario Pricing Engine
        </h1>
        <p className="mt-2 text-sm text-slate-400">
          Pricing scenarios are calculated by the GX Pricing Engine.
        </p>
      </header>

      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 gap-5 rounded-xl border border-slate-700 bg-slate-900 p-6 md:grid-cols-2"
      >
        <div>
          <label className={labelClass} htmlFor="creditScore">Credit Score (FICO)</label>
          <input id="creditScore" name="creditScore" type="number" min="300" max="850" required className={inputClass} placeholder="740" />
        </div>

        <div>
          <label className={labelClass} htmlFor="ltv">LTV (%)</label>
          <input id="ltv" name="ltv" type="number" min="0.01" max="100" step="0.01" required className={inputClass} placeholder="80" />
        </div>

        <div>
          <label className={labelClass} htmlFor="dti">DTI (%)</label>
          <input id="dti" name="dti" type="number" min="0" max="100" step="0.01" className={inputClass} placeholder="Optional" />
        </div>

        <div>
          <label className={labelClass} htmlFor="loanAmount">Loan Amount ($)</label>
          <input id="loanAmount" name="loanAmount" type="number" min="1" required className={inputClass} placeholder="350000" />
        </div>

        <div>
          <label className={labelClass} htmlFor="product">Product Type</label>
          <select id="product" name="product" defaultValue="conventional" className={inputClass}>
            <option value="conventional">Conventional / Standard</option>
            <option value="jumbo">Jumbo</option>
            <option value="non-qm">Non-QM</option>
            <option value="dscr">DSCR</option>
            <option value="bank statement">Bank Statement</option>
            <option value="asset qualifier">Asset Qualifier</option>
          </select>
        </div>

        <div>
          <label className={labelClass} htmlFor="term">Rate Term</label>
          <select id="term" name="term" defaultValue="30" className={inputClass}>
            <option value="30">30-Year Fixed</option>
            <option value="15">15-Year Fixed</option>
            <option value="10">10-Year Fixed</option>
            <option value="7">7/1 ARM</option>
            <option value="5">5/1 ARM</option>
          </select>
        </div>

        <div>
          <label className={labelClass} htmlFor="occupancy">Occupancy</label>
          <select id="occupancy" name="occupancy" defaultValue="primary" className={inputClass}>
            <option value="primary">Primary Residence</option>
            <option value="second_home">Second Home</option>
            <option value="investment">Investment Property</option>
          </select>
        </div>

        <div>
          <label className={labelClass} htmlFor="purpose">Loan Purpose</label>
          <select id="purpose" name="purpose" defaultValue="purchase" className={inputClass}>
            <option value="purchase">Purchase</option>
            <option value="refinance">Rate-and-Term Refinance</option>
            <option value="cash-out">Cash-Out Refinance</option>
            <option value="delayed financing">Delayed Financing</option>
          </select>
        </div>

        <div>
          <label className={labelClass} htmlFor="propertyType">Property Type</label>
          <select id="propertyType" name="property_type" defaultValue="single_family" className={inputClass}>
            <option value="single_family">Single Family</option>
            <option value="condo">Condominium</option>
            <option value="non_warrantable_condo">Non-Warrantable Condo</option>
            <option value="2_4_unit">2–4 Units</option>
            <option value="mixed_use">Mixed Use</option>
          </select>
        </div>

        <div>
          <label className={labelClass} htmlFor="state">Property State (optional)</label>
          <input id="state" name="state" type="text" maxLength={2} className={inputClass} placeholder="NY" />
        </div>

        <div>
          <label className={labelClass} htmlFor="investor">Investor</label>
          <select id="investor" name="investor" defaultValue="SubstantialFunding" className={inputClass}>
            <option value="SubstantialFunding">Substantial Funding</option>
            <option value="Bayview">Bayview</option>
            <option value="AXA">AXA</option>
            <option value="Wealthfront">Wealthfront</option>
          </select>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="col-span-1 rounded-lg bg-emerald-400 px-6 py-3 font-semibold text-slate-950 transition hover:bg-emerald-300 disabled:opacity-50 md:col-span-2"
        >
          {loading ? "Calculating with GX Pricing Engine..." : "Run Pricing Scenario"}
        </button>
      </form>

      {error && (
        <p role="alert" className="rounded-lg border border-red-800 bg-red-950/40 p-4 text-sm text-red-300">
          {error}
        </p>
      )}

      {result && (
        <section className="space-y-5 rounded-xl border border-slate-700 bg-slate-900 p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-2xl font-bold text-emerald-400">Engine Pricing Results</h2>
            <span className="text-xs text-slate-400">
              Engine version {version ?? result.version ?? "—"}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="rounded-lg bg-slate-800 p-4">
              <p className="text-sm text-slate-400">Base Rate</p>
              <p className="mt-1 text-2xl font-semibold"><Rate value={result.base_rate} /></p>
            </div>

            <div className="rounded-lg bg-slate-800 p-4">
              <p className="text-sm text-slate-400">FICO / LTV Adjustment</p>
              <p className="mt-1 text-2xl font-semibold">
                {result.fico_ltv_adjustment > 0 ? "+" : ""}
                {result.fico_ltv_adjustment.toFixed(4)} pp
              </p>
              {result.adjustment_source && (
                <p className="mt-1 text-xs text-slate-400">{result.adjustment_source}</p>
              )}
            </div>

            <div className="rounded-lg bg-slate-800 p-4">
              <p className="text-sm text-slate-400">Investor Adjustment</p>
              <p className="mt-1 text-2xl font-semibold">
                {result.investor_adjustment > 0 ? "+" : ""}
                {result.investor_adjustment.toFixed(4)} pp
              </p>
              <p className="mt-1 text-xs text-slate-400">{result.investor}</p>
            </div>

            <div className="rounded-lg bg-slate-800 p-4">
              <p className="text-sm text-slate-400">Adjusted Rate</p>
              <p className="mt-1 text-2xl font-semibold"><Rate value={result.adjusted_rate} /></p>
            </div>

            <div className="rounded-lg bg-slate-800 p-4">
              <p className="text-sm text-slate-400">Rate Type</p>
              <p className="mt-1 text-lg font-semibold">{result.rate_type}</p>
            </div>
          </div>

          {result.adjustments && Object.keys(result.adjustments).length > 0 && (
            <div className="space-y-3">
              <h3 className="text-lg font-semibold text-white">Individual Engine Adjustments</h3>
              <div className="divide-y divide-slate-700 rounded-lg border border-slate-700">
                {Object.entries(result.adjustments).map(([name, value]) => (
                  <div key={name} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
                    <span className="text-slate-300">{name.replaceAll("_", " ")}</span>
                    <span className="font-medium text-white">
                      <AdjustmentValue value={value} />
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-5">
            <p className="text-sm font-medium text-emerald-300">Final Engine Rate</p>
            <p className="mt-1 text-4xl font-bold text-emerald-300">
              <Rate value={result.final_rate} />
            </p>
            <p className="mt-2 text-xs text-slate-400">
              Calculated by the GX Pricing Engine. Adjustments are percentage points, not basis points.
            </p>
          </div>

          {result.pricing_model && (
            <p className="text-xs text-slate-500">Pricing model: {result.pricing_model}</p>
          )}
        </section>
      )}
    </main>
  );
}



