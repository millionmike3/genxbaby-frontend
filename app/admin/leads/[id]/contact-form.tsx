
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

interface ContactFormProps {
  leadId: string;
}

const optionStyle: React.CSSProperties = {
  color: "#111827",
  backgroundColor: "#ffffff",
};

export default function ContactForm({ leadId }: ContactFormProps) {
  const router = useRouter();

  const [channel, setChannel] = useState("phone");
  const [outcome, setOutcome] = useState("connected");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [messageIsError, setMessageIsError] = useState(false);

  async function handleSubmit(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (saving) return;

    setSaving(true);
    setMessage("");
    setMessageIsError(false);

    try {
      const response = await fetch(
        `/api/leads/${encodeURIComponent(leadId)}/contact`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            channel,
            outcome,
            notes: notes.trim(),
          }),
        }
      );

      const result = await response.json();

      if (!response.ok || result.success !== true) {
        throw new Error(
          result.error || "Unable to save contact attempt."
        );
      }

      setNotes("");
      setMessage("Contact attempt saved successfully.");
      setMessageIsError(false);

      router.refresh();
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Unable to save contact attempt."
      );
      setMessageIsError(true);
    } finally {
      setSaving(false);
    }
  }

  const selectClassName =
    "lead-contact-select w-full rounded-md border border-gray-600 " +
    "bg-[#111b27] p-2 text-white outline-none focus:border-emerald-500 " +
    "focus:ring-1 focus:ring-emerald-500";

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2">
        <label className="block text-sm text-white">
          <span className="mb-1 block font-medium">
            Contact channel
          </span>

          <select
            value={channel}
            onChange={(event) => setChannel(event.target.value)}
            className={selectClassName}
            required
            disabled={saving}
          >
            <option style={optionStyle} value="phone">
              Phone
            </option>
            <option style={optionStyle} value="sms">
              SMS
            </option>
            <option style={optionStyle} value="email">
              Email
            </option>
            <option style={optionStyle} value="in_person">
              In person
            </option>
            <option style={optionStyle} value="other">
              Other
            </option>
          </select>
        </label>

        <label className="block text-sm text-white">
          <span className="mb-1 block font-medium">
            Outcome
          </span>

          <select
            value={outcome}
            onChange={(event) => setOutcome(event.target.value)}
            className={selectClassName}
            required
            disabled={saving}
          >
            <option style={optionStyle} value="connected">
              Connected
            </option>
            <option style={optionStyle} value="no_answer">
              No answer
            </option>
            <option style={optionStyle} value="left_voicemail">
              Left voicemail
            </option>
            <option
              style={optionStyle}
              value="follow_up_scheduled"
            >
              Follow-up scheduled
            </option>
          </select>
        </label>
      </div>

      <label className="block text-sm text-white">
        <span className="mb-1 block font-medium">
          Contact notes
        </span>

        <textarea
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          maxLength={4000}
          rows={4}
          placeholder="Record the conversation, borrower response, or next steps..."
          disabled={saving}
          className="w-full rounded-md border border-gray-600 bg-[#111b27] p-3 text-white placeholder:text-gray-400 outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
        />
      </label>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={saving}
          className="rounded-md bg-emerald-600 px-4 py-2 font-medium text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {saving ? "Saving..." : "Save Contact Attempt"}
        </button>

        {message && (
          <p
            role="status"
            aria-live="polite"
            className={`text-sm ${
              messageIsError
                ? "text-red-400"
                : "text-emerald-400"
            }`}
          >
            {message}
          </p>
        )}
      </div>
    </form>
  );
}
