
"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";

interface ContactForm {
  name: string;
  email: string;
  message: string;
}

export default function InvestPage() {
  const [form, setForm] = useState<ContactForm>({
    name: "",
    email: "",
    message: "",
  });

  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState("");

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  const sendEmail = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (loading) return;

    setLoading(true);
    setStatus("");

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...form,
          inquiryType: "investor",
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Unable to send your message.");
      }

      setStatus(
        "Your message has been successfully submitted. Our team will be in touch!"
      );

      setForm({
        name: "",
        email: "",
        message: "",
      });
    } catch (error) {
      setStatus(
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="px-6 py-20 max-w-4xl mx-auto text-slate-200">

      <Image
        src="/images/invest.jpg"
        alt="Invest with GenXBaby"
        width={1600}
        height={900}
        priority
        className="rounded-xl mb-10 w-full h-auto"
      />

      <h1 className="text-4xl font-bold mb-6 text-white">
        Invest With GenXBaby
      </h1>

      <p className="text-lg leading-relaxed mb-10">
        Learn more about purchasing an Investor Account, accessing deal
        intelligence, and leveraging GenXBaby's underwriting engine.
        Our investor ecosystem provides real-time deal grading,
        ARV/DSCR/NOI automation, behavioral intelligence scoring,
        and lender suitability matching — giving investors a
        powerful advantage in today's market.
      </p>

      <div className="mb-8">
        <h2 className="text-2xl font-bold text-white mb-3">
          Contact Our Investment Team
        </h2>

        <p className="text-slate-400">
          Interested in investing with GenXBaby? Submit your
          information below and our team will contact you.
        </p>
      </div>

      <form onSubmit={sendEmail} className="space-y-5">

        <input
          type="text"
          name="name"
          placeholder="Your Name"
          value={form.name}
          onChange={handleChange}
          required
          maxLength={100}
          autoComplete="name"
          className="w-full p-4 rounded-lg bg-slate-800 border border-slate-700 text-white focus:outline-none focus:border-[#3CF46B]"
        />

        <input
          type="email"
          name="email"
          placeholder="Your Email"
          value={form.email}
          onChange={handleChange}
          required
          maxLength={254}
          autoComplete="email"
          className="w-full p-4 rounded-lg bg-slate-800 border border-slate-700 text-white focus:outline-none focus:border-[#3CF46B]"
        />

        <textarea
          name="message"
          placeholder="Tell us how you would like to work with GenXBaby..."
          value={form.message}
          onChange={handleChange}
          required
          maxLength={5000}
          rows={6}
          className="w-full p-4 rounded-lg bg-slate-800 border border-slate-700 text-white focus:outline-none focus:border-[#3CF46B]"
        />

        {status && (
          <div
            role="status"
            aria-live="polite"
            className="p-4 rounded-lg bg-slate-800 border border-slate-700 text-[#3CF46B]"
          >
            {status}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="px-8 py-4 bg-[#3CF46B] text-black font-bold rounded-full hover:bg-[#32d45f] transition disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? "Sending Message..." : "Contact GenXBaby"}
        </button>

      </form>
    </section>
  );
}
