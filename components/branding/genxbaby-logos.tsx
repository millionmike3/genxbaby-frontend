
"use client";

import React, { useId } from "react";
import { motion, useReducedMotion } from "framer-motion";

type LogoProps = React.SVGProps<SVGSVGElement>;

/* -------------------------------------------------------
   SHARED SYMBOL — ROTATING NINJA STAR
-------------------------------------------------------- */

const Symbol = ({ size = 64 }: { size?: number }) => {
  const id = useId().replace(/:/g, "");
  const reducedMotion = useReducedMotion();

  const starGradient = `gx-star-${id}`;
  const pentagonGradient = `gx-pentagon-${id}`;
  const glow = `gx-glow-${id}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      xmlns="http://www.w3.org/2000/svg"
      className="shrink-0"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={starGradient} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#D7FFF2" />
          <stop offset="40%" stopColor="#27F0BD" />
          <stop offset="100%" stopColor="#007B60" />
        </linearGradient>

        <linearGradient id={pentagonGradient} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#D7FFF2" />
          <stop offset="55%" stopColor="#27F0BD" />
          <stop offset="100%" stopColor="#00A982" />
        </linearGradient>

        <filter id={glow} x="-100%" y="-100%" width="300%" height="300%">
          <feGaussianBlur stdDeviation="2.5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* ROTATING FOUR-POINT NINJA STAR */}
      <motion.g
        style={{ transformOrigin: "50px 50px" }}
        animate={reducedMotion ? { rotate: 0 } : { rotate: 360 }}
        transition={{
          duration: 18,
          repeat: reducedMotion ? 0 : Infinity,
          ease: "linear",
        }}
      >
        <path
          d="
            M50 3
            L61 37
            L97 50
            L61 63
            L50 97
            L39 63
            L3 50
            L39 37
            Z
          "
          fill={`url(#${starGradient})`}
          fillOpacity="0.12"
          stroke={`url(#${starGradient})`}
          strokeWidth="2.5"
          strokeLinejoin="miter"
          filter={`url(#${glow})`}
        />

        <path
          d="
            M50 7 L56 40
            M93 50 L60 56
            M50 93 L44 60
            M7 50 L40 44
          "
          fill="none"
          stroke="#B5FFE9"
          strokeWidth="1"
          opacity="0.55"
        />
      </motion.g>

      {/* STATIONARY CENTER PENTAGON */}
      <path
        d="M50 34 L66 46 L60 65 L40 65 L34 46 Z"
        fill={`url(#${pentagonGradient})`}
        fillOpacity="0.2"
        stroke={`url(#${pentagonGradient})`}
        strokeWidth="2"
        strokeLinejoin="round"
      />

      {/* PULSATING CENTER */}
      <motion.g
        style={{ transformOrigin: "50px 51px" }}
        animate={
          reducedMotion
            ? { opacity: 1, scale: 1 }
            : {
                opacity: [0.45, 1, 0.45],
                scale: [0.65, 1.4, 0.65],
              }
        }
        transition={{
          duration: 1.6,
          repeat: reducedMotion ? 0 : Infinity,
          ease: "easeInOut",
        }}
      >
        <circle
          cx="50"
          cy="51"
          r="9"
          fill="#27F0BD"
          opacity="0.25"
          filter={`url(#${glow})`}
        />
        <circle cx="50" cy="51" r="3" fill="#E8FFF7" />
      </motion.g>
    </svg>
  );
};

/* -------------------------------------------------------
   SHARED WORDMARK
-------------------------------------------------------- */

const Wordmark = ({
  color,
  size = 28,
}: {
  color: string;
  size?: number;
}) => (
  <span
    style={{
      color,
      fontSize: size,
      fontWeight: 800,
      letterSpacing: "0.09em",
      lineHeight: 1,
      whiteSpace: "nowrap",
    }}
  >
    GEN<span style={{ color: "#27F0BD" }}>X</span>BABY
  </span>
);

/* -------------------------------------------------------
   LIGHT MODE LOGO
-------------------------------------------------------- */

export const GenXBabyLogoLight = (props: LogoProps) => (
  <svg
    width={220}
    height={76}
    viewBox="0 0 220 76"
    xmlns="http://www.w3.org/2000/svg"
    {...props}
  >
    <Symbol size={64} />
  </svg>
);

/* -------------------------------------------------------
   DARK MODE LOGO
-------------------------------------------------------- */

export const GenXBabyLogoDark = (props: LogoProps) => (
  <svg
    width={220}
    height={76}
    viewBox="0 0 220 76"
    xmlns="http://www.w3.org/2000/svg"
    {...props}
  >
    <Symbol size={64} />
  </svg>
);

/* -------------------------------------------------------
   MOBILE LOGO — NAVBAR AND FOOTER
-------------------------------------------------------- */

export const GenXBabyLogoMobile = ({
  className = "",
}: {
  className?: string;
}) => (
  <div className={`inline-flex items-center gap-2 ${className}`}>
    <Symbol size={38} />
    <Wordmark color="#F0F8F5" size={18} />
  </div>
);

/* -------------------------------------------------------
   FULL LOGO — MARKETING PAGES
-------------------------------------------------------- */

export const GenXBabyLogoFull = ({
  className = "",
}: {
  className?: string;
}) => (
  <div className={`inline-flex items-center gap-4 ${className}`}>
    <Symbol size={58} />
    <Wordmark color="#F0F8F5" size={30} />
  </div>
);
