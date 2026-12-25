"use client";

import { useCallback, useEffect, useState } from "react";

type FundingRequest = {
  id: string;
  amount: number;
  type: "CONTRIBUTION" | "WITHDRAWAL";
  status: string;
  createdAt: string;
};

const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

export default function InvestorFundingPage() {
  const [amount, setAmount] = useState("");
  const [type, setType] = useState<"CONTRIBUTION" | "WITHDRAWAL">(
    "CONTRIBUTION"
  );
  const [message, setMessage] = useState("");
  const [requests, setRequests] = useState<FundingRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const loadRequests = useCallback(async () => {
    setLoading(true);

    try {
      const res = await fetch("/api/investor/funding", {
        method: "GET",
        cache: "no-store",
      });

      const data = await res.json();

      if (!res.ok) {
        setMessage(data.error || "Unable to load funding history.");
        return;
      }

      setRequests(Array.isArray(data.requests) ? data.requests : []);
    } catch {
      setMessage("Unable to connect to the funding service.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRequests();
  }, [loadRequests]);

  async function submitRequest() {
    const requestedAmount = Number(amount);

    if (!Number.isFinite(requestedAmount) || requestedAmount <= 0) {
      setMessage("Enter a valid amount greater than zero.");
      return;
    }

    setSubmitting(true);
    setMessage("");

    try {
      const res = await fetch("/api/investor/funding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: requestedAmount,
          type,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setMessage(data.error || "Unable to submit your request.");
        return;
      }

      setAmount("");
      setMessage("Your funding request was submitted and is pending review.");
      await loadRequests();
    } catch {
      setMessage("Unable to connect to the funding service.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-10">
      <div>
        <h1 className="text-4xl font-bold mb-4">Funding & Withdrawals</h1>
        <p className="text-slate-300 text-lg">
          Submit capital contribution or distribution requests and track their
          status.
        </p>
        <p className="text-slate-400 text-sm mt-2">
          Requests are subject to review. Submitting a request does not move
          funds or execute a transfer.
        </p>
      </div>

      <div className="bg-slate-800/60 p-6 rounded-xl border border-slate-700 space-y-6">
        <div className="space-y-2">
          <label className="text-slate-300 text-sm" htmlFor="funding-type">
            Request Type
          </label>
          <select
            id="funding-type"
            value={type}
            onChange={(e) =>
              setType(e.target.value as "CONTRIBUTION" | "WITHDRAWAL")
            }
            className="bg-slate-700 text-slate-100 p-2 rounded-lg border border-slate-600"
          >
            <option value="CONTRIBUTION">Add Capital</option>
            <option value="WITHDRAWAL">Request Distribution</option>
          </select>
        </div>

        <div className="space-y-2">
          <label className="text-slate-300 text-sm" htmlFor="funding-amount">
            Amount (USD)
          </label>
          <input
            id="funding-amount"
            type="number"
            min="0.01"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="bg-slate-700 text-slate-100 p-2 rounded-lg border border-slate-600 w-full"
            placeholder="Enter amount"
          />
        </div>

        <button
          type="button"
          onClick={submitRequest}
          disabled={submitting || !amount}
          className="px-4 py-2 bg-green-600 hover:bg-green-500 disabled:opacity-50 text-white rounded-lg"
        >
          {submitting ? "Submitting..." : "Submit Request"}
        </button>

        {message && (
          <p role="status" className="text-slate-300 text-sm mt-2">
            {message}
          </p>
        )}
      </div>

      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-2xl font-semibold">Funding Request History</h2>
          <button
            type="button"
            onClick={() => void loadRequests()}
            disabled={loading}
            className="text-emerald-400 hover:text-emerald-300 text-sm disabled:opacity-50"
          >
            {loading ? "Refreshing..." : "Refresh"}
          </button>
        </div>

        {loading ? (
          <p className="text-slate-400">Loading funding history...</p>
        ) : requests.length === 0 ? (
          <div className="bg-slate-800/40 border border-slate-700 rounded-xl p-6">
            <p className="text-slate-400">
              No funding requests have been submitted.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-700">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-800 text-slate-300">
                <tr>
                  <th className="p-4">Date</th>
                  <th className="p-4">Type</th>
                  <th className="p-4">Amount</th>
                  <th className="p-4">Status</th>
                </tr>
              </thead>
              <tbody>
                {requests.map((request) => (
                  <tr
                    key={request.id}
                    className="border-t border-slate-700 text-slate-200"
                  >
                    <td className="p-4">
                      {new Date(request.createdAt).toLocaleDateString()}
                    </td>
                    <td className="p-4">
                      {request.type === "CONTRIBUTION"
                        ? "Add Capital"
                        : "Distribution"}
                    </td>
                    <td className="p-4">
                      {currency.format(request.amount)}
                    </td>
                    <td className="p-4">{request.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
