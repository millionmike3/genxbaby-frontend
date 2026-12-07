
"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";

interface ContactForm {
  name: string;
  email: string;
  message: string;
}

export default function PurchasePage() {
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
          inquiryType: "purchase",
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.ok) {
        throw new Error(
          result.error || "Unable to submit your purchase inquiry."
        );
      }

      setStatus(
        "Your purchase inquiry has been successfully submitted. Our sales team will be in touch!"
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

      {/* Header Image */}
      <Image
        src="/images/purchase.jpg"
        alt="Purchase GenXBaby Owner or Admin Account"
        width={1600}
        height={900}
        priority
        className="rounded-xl mb-10 w-full h-auto"
      />

      {/* Title */}
      <h1 className="text-4xl font-bold mb-6 text-white">
        Purchase an Owner or Admin Account
      </h1>

      {/* Intro Text */}
      <p className="text-lg leading-relaxed mb-10">
        Owner Accounts and Admin Accounts unlock
        enterprise-grade intelligence, governance, behavioral analytics,
        fraud detection, certified check management, and full ecosystem
        oversight. These accounts are designed for nonprofits,
        portfolio owners, commercial buyers, and enterprise operators
        who require institutional-level control.
      </p>

      {/* Contact Section */}
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-white mb-3">
          Speak With Our Sales Team
        </h2>

        <p className="text-slate-400">
          Interested in purchasing a GenXBaby Owner or Admin Account?
          Submit your information below and our team will contact you
          about account options and onboarding.
        </p>
      </div>

      {/* Contact Form */}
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
          className="w-full p-4 rounded-lg bg-slate-800 border border-slate-700 text-white focus:outline-none focus:border-blue-500"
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
          className="w-full p-4 rounded-lg bg-slate-800 border border-slate-700 text-white focus:outline-none focus:border-blue-500"
        />

        <textarea
          name="message"
          placeholder="Tell us about the Owner or Admin Account you are interested in..."
          value={form.message}
          onChange={handleChange}
          required
          maxLength={5000}
          rows={6}
          className="w-full p-4 rounded-lg bg-slate-800 border border-slate-700 text-white focus:outline-none focus:border-blue-500"
        />

        {/* Submission Status */}
        {status && (
          <div
            role="status"
            aria-live="polite"
            className="p-4 rounded-lg bg-slate-800 border border-slate-700 text-blue-400"
          >
            {status}
          </div>
        )}

        {/* Submit Button */}
        <button
          type="submit"
          disabled={loading}
          className="px-8 py-4 bg-blue-600 text-white font-bold rounded-full hover:bg-blue-500 transition disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? "Sending Inquiry..." : "Contact Sales"}
        </button>

      </form>
    </section>
  );
}
