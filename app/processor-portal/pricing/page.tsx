"use client";

import { useState } from "react";

const initialForm = {
  fico: "",
  ltv: "",
  loan_amount: "",
  property_type: "single_family",
  occupancy: "primary",
  purpose: "purchase",
  dti: "",
  dscr: "",
  state: "",
};

export default function ProcessorPricingPage() {
  const [form, setForm] = useState(initialForm);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [quote, setQuote] = useState<unknown>(null);

  function update(field: keyof typeof initialForm, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function submitQuote(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setQuote(null);

    const fico = Number(form.fico);
    const ltv = Number(form.ltv);
    const loanAmount = Number(form.loan_amount);
    const dti = form.dti.trim() ? Number(form.dti) : undefined;
    const dscr = form.dscr.trim() ? Number(form.dscr) : undefined;

    if (!Number.isInteger(fico) || fico < 300 || fico > 850) {
      setError("FICO must be an integer between 300 and 850.");
      return;
    }
    if (!Number.isFinite(ltv) || ltv <= 0 || ltv > 100) {
      setError("LTV must be greater than 0 and no higher than 100.");
      return;
    }
    if (!Number.isFinite(loanAmount) || loanAmount < 50000 || loanAmount > 3000000) {
      setError("Loan amount must be between $50,000 and $3,000,000.");
      return;
    }
    if (dti !== undefined && (!Number.isFinite(dti) || dti <= 0 || dti > 65)) {
      setError("DTI must be greater than 0 and no higher than 65.");
      return;
    }
    if (dscr !== undefined && (!Number.isFinite(dscr) || dscr <= 0)) {
      setError("DSCR must be a positive number.");
      return;
    }
    if (form.state.trim() && !/^[A-Za-z]{2}$/.test(form.state.trim())) {
      setError("Property state must be a two-letter abbreviation.");
      return;
    }

    const payload: Record<string, unknown> = {
      fico,
      ltv,
      loan_amount: loanAmount,
      property_type: form.property_type,
      occupancy: form.occupancy,
      purpose: form.purpose,
    };

    if (dti !== undefined) payload.dti = dti;
    if (dscr !== undefined) payload.dscr = dscr;
    if (form.state.trim()) payload.state = form.state.trim().toUpperCase();

    setLoading(true);
    try {
      const response = await fetch("/api/processor/pricing/quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          typeof data?.detail === "string"
            ? data.detail
            : typeof data?.error === "string"
              ? data.error
              : "Quote request failed."
        );
      }

      setQuote(data.result ?? data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to generate quote.");
    } finally {
      setLoading(false);
    }
  }

  const inputClass =
    "w-full rounded-lg border border-slate-600 bg-slate-950 px-3 py-3 text-white focus:border-cyan-400 focus:outline-none";
  const labelClass = "mb-2 block text-sm font-medium text-slate-300";

  return (
    <div className="mx-auto max-w-5xl space-y-8 text-white">
      <header>
        <p className="text-sm font-semibold uppercase tracking-widest text-cyan-400">
          Processor Workspace
        </p>
        <h1 className="mt-2 text-3xl font-bold">Manual Loan Quote</h1>
        <p className="mt-2 text-slate-400">
          Enter loan scenario details to generate an indicative pricing result.
          This standalone quote does not create or modify a borrower application.
        </p>
      </header>

      <form
        onSubmit={submitQuote}
        className="space-y-6 rounded-2xl border border-slate-700 bg-slate-800/60 p-6"
      >
        <section>
          <h2 className="mb-5 text-xl font-semibold">Loan details</h2>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            <div>
              <label className={labelClass} htmlFor="fico">FICO score</label>
              <input id="fico" className={inputClass} type="number" min="300" max="850" step="1" required value={form.fico} onChange={(e) => update("fico", e.target.value)} placeholder="740" />
            </div>
            <div>
              <label className={labelClass} htmlFor="ltv">Loan-to-value (%)</label>
              <input id="ltv" className={inputClass} type="number" min="0.01" max="100" step="0.01" required value={form.ltv} onChange={(e) => update("ltv", e.target.value)} placeholder="75" />
            </div>
            <div>
              <label className={labelClass} htmlFor="loan_amount">Loan amount ($)</label>
              <input id="loan_amount" className={inputClass} type="number" min="50000" max="3000000" step="1000" required value={form.loan_amount} onChange={(e) => update("loan_amount", e.target.value)} placeholder="350000" />
            </div>
            <div>
              <label className={labelClass} htmlFor="property_type">Property type</label>
              <select id="property_type" className={inputClass} value={form.property_type} onChange={(e) => update("property_type", e.target.value)}>
                <option value="single_family">Single family</option>
                <option value="condo">Condominium</option>
                <option value="non_warrantable_condo">Non-warrantable condominium</option>
                <option value="2_4_unit">2–4 unit</option>
              </select>
            </div>
            <div>
              <label className={labelClass} htmlFor="occupancy">Occupancy</label>
              <select id="occupancy" className={inputClass} value={form.occupancy} onChange={(e) => update("occupancy", e.target.value)}>
                <option value="primary">Primary residence</option>
                <option value="second_home">Second home</option>
                <option value="investment">Investment property</option>
              </select>
            </div>
            <div>
              <label className={labelClass} htmlFor="purpose">Loan purpose</label>
              <select id="purpose" className={inputClass} value={form.purpose} onChange={(e) => update("purpose", e.target.value)}>
                <option value="purchase">Purchase</option>
                <option value="refinance">Rate-and-term refinance</option>
                <option value="cash_out">Cash-out refinance</option>
                <option value="delayed_financing">Delayed financing</option>
              </select>
            </div>
          </div>
        </section>

        <section className="border-t border-slate-700 pt-6">
          <h2 className="mb-2 text-xl font-semibold">Additional qualification details</h2>
          <p className="mb-5 text-sm text-slate-400">Optional fields. Leave blank if unavailable.</p>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            <div>
              <label className={labelClass} htmlFor="dti">Debt-to-income (%)</label>
              <input id="dti" className={inputClass} type="number" min="0.01" max="65" step="0.01" value={form.dti} onChange={(e) => update("dti", e.target.value)} placeholder="Optional" />
            </div>
            <div>
              <label className={labelClass} htmlFor="dscr">DSCR</label>
              <input id="dscr" className={inputClass} type="number" min="0.01" step="0.01" value={form.dscr} onChange={(e) => update("dscr", e.target.value)} placeholder="Optional" />
            </div>
            <div>
              <label className={labelClass} htmlFor="state">Property state</label>
              <input id="state" className={inputClass} type="text" maxLength={2} value={form.state} onChange={(e) => update("state", e.target.value)} placeholder="NY" />
            </div>
          </div>
        </section>

        {error && (
          <div role="alert" className="rounded-lg border border-red-500/40 bg-red-950/40 p-4 text-sm text-red-300">
            {error}
          </div>
        )}

        <div className="flex flex-wrap gap-3 border-t border-slate-700 pt-6">
          <button type="submit" disabled={loading} className="rounded-lg bg-cyan-600 px-6 py-3 font-semibold text-white hover:bg-cyan-500 disabled:opacity-50">
            {loading ? "Generating quote..." : "Generate Quote"}
          </button>
          <button type="button" disabled={loading} onClick={() => { setForm(initialForm); setQuote(null); setError(""); }} className="rounded-lg border border-slate-600 px-6 py-3 font-semibold text-slate-200 hover:bg-slate-700 disabled:opacity-50">
            Clear
          </button>
        </div>
      </form>

      {quote !== null && (
        <section className="space-y-4 rounded-2xl border border-cyan-500/30 bg-slate-800/60 p-6">
          <h2 className="text-xl font-semibold">Pricing result</h2>
          <p className="text-sm text-slate-400">Generated by the GX Pricing Engine.</p>
          <pre className="max-h-[600px] overflow-auto rounded-lg bg-slate-950 p-5 text-sm leading-relaxed text-cyan-100">
            {JSON.stringify(quote, null, 2)}
          </pre>
          <p className="text-xs text-slate-400">
            Indicative pricing only. Confirm eligibility, pricing assumptions,
            and applicable disclosures before presenting terms as an offer.
          </p>
        </section>
      )}
    </div>
  );
}