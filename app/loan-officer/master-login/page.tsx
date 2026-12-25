"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

export default function LoanOfficerLoginPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setLoading(true);

    const formData = new FormData(e.currentTarget);
    const email = String(formData.get("email") ?? "");
    const password = String(formData.get("password") ?? "");

    try {
      const res = await fetch("/api/auth/backend-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        cache: "no-store",
        body: JSON.stringify({
          email,
          password,
          expectedRole: "LOAN_OFFICER",
        }),
      });

      const json = await res.json().catch(() => ({}));

      if (
        !res.ok ||
        json.success !== true ||
        json.role !== "LOAN_OFFICER"
      ) {
        setError(json.error || "Loan Officer login failed.");
        setLoading(false);
        return;
      }

      router.replace("/loan-officer-portal");
      router.refresh();
    } catch {
      setError("Unable to contact the authentication service.");
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-6">
      <div className="bg-neutral-900 border border-neutral-700 rounded-xl p-8 w-full max-w-md space-y-6">
        <h1 className="text-3xl font-bold text-[#3CF46B] text-center">
          Loan Officer Login
        </h1>

        {error && (
          <p className="text-red-400 text-sm text-center">{error}</p>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="flex flex-col">
            <label className="text-sm text-slate-400 mb-1">Email</label>
            <input
              type="email"
              name="email"
              required
              autoComplete="username"
              className="bg-slate-800 text-white px-3 py-2 rounded-md"
            />
          </div>

          <div className="flex flex-col">
            <label className="text-sm text-slate-400 mb-1">Password</label>
            <input
              type="password"
              name="password"
              required
              autoComplete="current-password"
              className="bg-slate-800 text-white px-3 py-2 rounded-md"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full px-6 py-3 bg-[#3CF46B] text-black font-semibold rounded-lg hover:bg-[#32d05f] transition disabled:opacity-60"
          >
            {loading ? "Signing in..." : "Login"}
          </button>
        </form>
      </div>
    </main>
  );
}