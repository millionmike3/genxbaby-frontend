
"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";

const capabilities = [
  "Real-time mortgage pricing",
  "Behavioral intelligence",
  "AI-powered underwriting",
  "Institutional investor reporting",
];

export default function Hero() {
  const shouldReduceMotion = useReducedMotion();

  const reveal = {
    hidden: {
      opacity: 0,
      y: shouldReduceMotion ? 0 : 24,
    },
    visible: {
      opacity: 1,
      y: 0,
    },
  };

  const transition = (delay: number) => ({
    duration: shouldReduceMotion ? 0 : 0.85,
    delay: shouldReduceMotion ? 0 : delay,
    ease: "easeOut" as const,
  });

  return (
    <section className="relative isolate flex min-h-[88vh] flex-col items-center justify-center overflow-hidden bg-[#070b11] px-5 pb-20 pt-28 text-white sm:px-8 md:min-h-[92vh] md:pt-32">

      {/* CINEMATIC BACKGROUND */}
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_35%,rgba(0,214,160,0.15),transparent_48%)]" />

        <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.025)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.025)_1px,transparent_1px)] bg-[size:64px_64px] [mask-image:linear-gradient(to_bottom,black,transparent_85%)]" />

        <div className="absolute -left-48 top-20 h-[420px] w-[420px] rounded-full bg-emerald-500/10 blur-[140px]" />

        <div className="absolute -right-48 bottom-0 h-[460px] w-[460px] rounded-full bg-cyan-500/[0.07] blur-[150px]" />

        <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-emerald-400/30 to-transparent" />
      </div>

      <div className="relative mx-auto flex w-full max-w-7xl flex-col items-center text-center">

        {/* ANIMATED GENXBABY WORDMARK — NO SEPARATE LOGO */}
       
        <motion.h1
          variants={reveal}
          initial="hidden"
          animate="visible"
          transition={transition(0.15)}
          className="flex items-center justify-center whitespace-nowrap text-5xl font-extrabold leading-none tracking-[-0.045em] sm:text-7xl md:text-8xl lg:text-[7.5rem]"
          aria-label="Gen X Baby"
        >
          <span className="mr-[0.16em] text-white drop-shadow-[0_0_20px_rgba(255,255,255,0.12)]">
            GEN
          </span>

          <motion.span
            className="relative mx-[0.08em] text-[#27f0bd] drop-shadow-[0_0_25px_rgba(39,240,189,0.8)]"
            animate={
              shouldReduceMotion
                ? { opacity: 1 }
                : {
                    opacity: [1, 0.72, 1],
                    textShadow: [
                      "0 0 12px rgba(39,240,189,0.45)",
                      "0 0 38px rgba(39,240,189,1)",
                      "0 0 12px rgba(39,240,189,0.45)",
                    ],
                  }
            }
            transition={{
              duration: 2,
              repeat: shouldReduceMotion ? 0 : Infinity,
              ease: "easeInOut",
            }}
          >
            X
          </motion.span>

          <span className="ml-[0.16em] text-white drop-shadow-[0_0_20px_rgba(255,255,255,0.12)]">
            BABY
          </span>
        </motion.h1>


        {/* PLATFORM INDICATOR */}
        <motion.div
          variants={reveal}
          initial="hidden"
          animate="visible"
          transition={transition(0.3)}
          className="mt-9 inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/[0.07] px-4 py-2"
        >
          <span className="relative flex h-2 w-2">
            {!shouldReduceMotion && (
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-50" />
            )}
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
          </span>

          <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-emerald-300 sm:text-xs">
            Intelligent Mortgage Infrastructure
          </span>
        </motion.div>

        {/* PRIMARY HEADLINE */}
        <motion.h2
          variants={reveal}
          initial="hidden"
          animate="visible"
          transition={transition(0.45)}
          className="mt-8 max-w-5xl text-4xl font-extrabold leading-[1.08] tracking-[-0.045em] sm:text-5xl md:text-6xl lg:text-7xl"
        >
          The Future of Mortgage Intelligence

          <span className="mt-3 block bg-gradient-to-r from-[#27f0bd] via-[#00d6a0] to-[#8cf7c9] bg-clip-text text-transparent">
            Starts Here.
          </span>
        </motion.h2>

        {/* SUPPORTING MESSAGE */}
        <motion.p
          variants={reveal}
          initial="hidden"
          animate="visible"
          transition={transition(0.6)}
          className="mx-auto mt-7 max-w-3xl text-base leading-8 text-slate-400 sm:text-lg md:text-xl"
        >
          Behavioral intelligence meets financial confidence. GenXBaby brings
          mortgage pricing, loan intelligence, AI-powered workflows, and
          investor visibility together in one connected ecosystem.
        </motion.p>

        {/* PLATFORM CAPABILITIES */}
        <motion.div
          variants={reveal}
          initial="hidden"
          animate="visible"
          transition={transition(0.7)}
          className="mt-9 flex max-w-4xl flex-wrap items-center justify-center gap-x-6 gap-y-3"
        >
          {capabilities.map((capability) => (
            <div
              key={capability}
              className="flex items-center gap-2 text-xs font-medium tracking-wide text-slate-300 sm:text-sm"
            >
              <svg
                viewBox="0 0 20 20"
                fill="none"
                className="h-4 w-4 shrink-0 text-emerald-400"
                aria-hidden="true"
              >
                <path
                  d="m5 10 3.2 3.2L15.5 6"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>

              {capability}
            </div>
          ))}
        </motion.div>

        {/* CALLS TO ACTION */}
        <motion.div
          variants={reveal}
          initial="hidden"
          animate="visible"
          transition={transition(0.85)}
          className="mt-12 flex w-full flex-col justify-center gap-4 sm:w-auto sm:flex-row"
        >
          <Link
            href="/borrow"
            className="group inline-flex min-w-44 items-center justify-center gap-3 rounded-xl bg-[#00d6a0] px-8 py-4 text-sm font-bold text-[#06120f] shadow-[0_0_35px_rgba(0,214,160,0.2)] transition duration-300 hover:-translate-y-1 hover:bg-[#27f0bd] hover:shadow-[0_0_45px_rgba(0,214,160,0.35)]"
          >
            Explore Borrowing

            <span className="transition-transform group-hover:translate-x-1">
              →
            </span>
          </Link>

          <Link
            href="/invest"
            className="inline-flex min-w-44 items-center justify-center rounded-xl border border-white/15 bg-white/[0.04] px-8 py-4 text-sm font-semibold text-white backdrop-blur-sm transition duration-300 hover:-translate-y-1 hover:border-emerald-400/50 hover:bg-white/[0.08]"
          >
            Explore Investing
          </Link>

          <Link
            href="/purchase"
            className="inline-flex min-w-44 items-center justify-center rounded-xl border border-white/15 px-8 py-4 text-sm font-semibold text-slate-300 transition duration-300 hover:-translate-y-1 hover:border-white/30 hover:bg-white/[0.06] hover:text-white"
          >
            Explore Licensing
          </Link>
        </motion.div>

        {/* BRAND SIGNATURE */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={transition(1)}
          className="mt-16 flex items-center gap-3 text-[10px] font-medium uppercase tracking-[0.24em] text-slate-500 sm:text-xs"
        >
          <span className="h-px w-8 bg-emerald-500/40" />

          One ecosystem. Connected intelligence.

          <span className="h-px w-8 bg-emerald-500/40" />
        </motion.div>
      </div>
    </section>
  );
}
