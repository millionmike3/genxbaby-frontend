"use client";

import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

const BASE_RATE = 7.25;

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

export default function PricingDemo() {
  const [loanAmount, setLoanAmount] = useState(350000);
  const [creditScore, setCreditScore] = useState(740);
  const [ltv, setLtv] = useState(80);

  const pricing = useMemo(() => {
    // Illustrative demo adjustments only. Not production pricing logic.
    const creditAdjustment =
      creditScore >= 760 ? -0.125 :
      creditScore >= 720 ? 0 :
      creditScore >= 680 ? 0.25 : 0.5;

    const ltvAdjustment =
      ltv <= 60 ? -0.125 :
      ltv <= 80 ? 0 :
      ltv <= 90 ? 0.25 : 0.5;

    const behaviorAdjustment = -0.125;
    const marketAdjustment = 0.0;

    const totalAdjustment =
      creditAdjustment +
      ltvAdjustment +
      behaviorAdjustment +
      marketAdjustment;

    const finalRate = BASE_RATE + totalAdjustment;
    const monthlyRate = finalRate / 100 / 12;
    const numberOfPayments = 360;

    const monthlyPayment =
      monthlyRate === 0
        ? loanAmount / numberOfPayments
        : loanAmount *
          (monthlyRate *
            Math.pow(1 + monthlyRate, numberOfPayments)) /
          (Math.pow(1 + monthlyRate, numberOfPayments) - 1);

    return {
      creditAdjustment,
      ltvAdjustment,
      behaviorAdjustment,
      marketAdjustment,
      totalAdjustment,
      finalRate,
      monthlyPayment,
    };
  }, [loanAmount, creditScore, ltv]);

  const adjustments = [
    {
      label: "Credit profile",
      value: pricing.creditAdjustment,
      description: "Illustrative credit tier",
    },
    {
      label: "Loan-to-value",
      value: pricing.ltvAdjustment,
      description: "Illustrative collateral tier",
    },
    {
      label: "Behavior intelligence",
      value: pricing.behaviorAdjustment,
      description: "Demonstration adjustment",
    },
    {
      label: "Market movement",
      value: pricing.marketAdjustment,
      description: "Demo market input",
    },
  ];

  return (
    <motion.section
      initial={{ opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.7 }}
      className="relative mx-auto mt-16 w-full max-w-3xl overflow-hidden rounded-3xl border border-emerald-400/20 bg-[#080f18] p-5 shadow-2xl shadow-black/40 sm:p-8"
    >
      <div className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-emerald-400/10 blur-3xl" />

      <div className="relative">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="mb-2 flex items-center gap-2">
              <span className="relative flex h-2.5 w-2.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-400" />
              </span>
              <span className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-300">
                Interactive demonstration
              </span>
            </div>

            <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Pricing Intelligence
            </h2>

            <p className="mt-2 text-sm text-slate-400">
              Explore how borrower and loan characteristics can affect a
              sample mortgage rate.
            </p>
          </div>

          <div className="rounded-xl border border-emerald-400/20 bg-emerald-400/5 px-4 py-3">
            <p className="text-xs text-slate-400">Calculation status</p>
            <p className="mt-1 flex items-center gap-2 text-sm font-semibold text-emerald-300">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              Automatically updated
            </p>
          </div>
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          <div className="space-y-6">
            <div>
              <div className="mb-2 flex items-center justify-between">
                <label htmlFor="demo-loan" className="text-sm font-medium text-slate-300">
                  Loan amount
                </label>
                <span className="font-semibold tabular-nums text-white">
                  {formatCurrency(loanAmount)}
                </span>
              </div>

              <input
                id="demo-loan"
                type="range"
                min={100000}
                max={1000000}
                step={5000}
                value={loanAmount}
                onChange={(event) => setLoanAmount(Number(event.target.value))}
                className="w-full cursor-pointer accent-emerald-400"
              />

              <div className="flex justify-between text-xs text-slate-500">
                <span>$100K</span>
                <span>$1M</span>
              </div>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <label htmlFor="demo-credit" className="text-sm font-medium text-slate-300">
                  Credit score
                </label>
                <span className="font-semibold tabular-nums text-white">
                  {creditScore}
                </span>
              </div>

              <input
                id="demo-credit"
                type="range"
                min={580}
                max={850}
                step={5}
                value={creditScore}
                onChange={(event) => setCreditScore(Number(event.target.value))}
                className="w-full cursor-pointer accent-emerald-400"
              />

              <div className="flex justify-between text-xs text-slate-500">
                <span>580</span>
                <span>850</span>
              </div>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <label htmlFor="demo-ltv" className="text-sm font-medium text-slate-300">
                  Loan-to-value (LTV)
                </label>
                <span className="font-semibold tabular-nums text-white">
                  {ltv}%
                </span>
              </div>

              <input
                id="demo-ltv"
                type="range"
                min={50}
                max={100}
                step={1}
                value={ltv}
                onChange={(event) => setLtv(Number(event.target.value))}
                className="w-full cursor-pointer accent-emerald-400"
              />

              <div className="flex justify-between text-xs text-slate-500">
                <span>50%</span>
                <span>100%</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setLoanAmount(350000);
                setCreditScore(740);
                setLtv(80);
              }}
              className="text-sm font-medium text-emerald-300 transition hover:text-emerald-200"
            >
              Reset demonstration
            </button>
          </div>

          <div className="rounded-2xl border border-slate-700/80 bg-[#0d1824] p-5">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
              Illustrative pricing result
            </p>

            <p className="mt-5 text-sm text-slate-400">Sample final rate</p>

            <AnimatePresence mode="wait">
              <motion.div
                key={pricing.finalRate.toFixed(3)}
                initial={{ opacity: 0.4, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
                className="mt-1 text-5xl font-bold tracking-tight text-emerald-300 tabular-nums"
              >
                {pricing.finalRate.toFixed(3)}%
              </motion.div>
            </AnimatePresence>

            <div className="mt-6 border-t border-slate-700 pt-5">
              <div className="flex justify-between text-sm">
                <span className="text-slate-400">Base rate</span>
                <span className="font-medium text-white">7.250%</span>
              </div>

              {adjustments.map((item) => (
                <div
                  key={item.label}
                  className="mt-3 flex items-center justify-between gap-3 text-sm"
                >
                  <div>
                    <p className="text-slate-300">{item.label}</p>
                    <p className="text-xs text-slate-500">{item.description}</p>
                  </div>

                  <span
                    className={`shrink-0 font-semibold tabular-nums ${
                      item.value < 0
                        ? "text-emerald-300"
                        : item.value > 0
                          ? "text-amber-300"
                          : "text-slate-400"
                    }`}
                  >
                    {item.value > 0 ? "+" : ""}
                    {item.value.toFixed(3)}%
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-5 rounded-xl border border-emerald-400/15 bg-emerald-400/5 p-4">
              <p className="text-xs text-slate-400">
                Estimated monthly principal and interest
              </p>

              <p className="mt-1 text-2xl font-bold text-white tabular-nums">
                {formatCurrency(pricing.monthlyPayment)}
                <span className="ml-1 text-sm font-normal text-slate-400">
                  / month
                </span>
              </p>

              <p className="mt-2 text-xs text-slate-500">
                Illustrative 30-year fixed payment. Excludes taxes, insurance,
                mortgage insurance, and other costs.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-2 rounded-xl border border-slate-700/70 bg-slate-900/50 p-4 sm:flex-row sm:items-start">
          <span className="text-emerald-300">ⓘ</span>
          <p className="text-xs leading-relaxed text-slate-400">
            Demonstration only. Rates and adjustments are illustrative and
            are not retrieved from the GenXBaby production pricing engine.
            Actual pricing depends on applicable program guidelines,
            eligibility, market data, lender rules, and an authorized pricing
            calculation.
          </p>
        </div>
      </div>
    </motion.section>
  );
}