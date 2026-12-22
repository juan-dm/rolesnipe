"use client";

import { useState } from "react";
import { getBrowserClient } from "../../lib/supabase-browser";

export function PrivacyRequests() {
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  async function send(type: "contact" | "analytics_erasure") {
    setSending(true);
    setMessage("");
    try {
      const { data } = await getBrowserClient().auth.getSession();
      if (!data.session) return setMessage("Sign in again to send a request.");
      const response = await fetch("/api/account/privacy?type=" + type, {
        method: "POST",
        headers: { Authorization: "Bearer " + data.session.access_token },
      });
      if (!response.ok) throw new Error();
      setMessage(type === "contact"
        ? "Request received. We’ll reply to your sign-in email."
        : "Deletion request received. We’ll email you after reviewing older analytics records.");
    } catch {
      setMessage("We couldn’t confirm your request. Please try again.");
    } finally {
      setSending(false);
    }
  }

  return (
    <section id="privacy" className="border-t border-foreground/15 pt-6">
      <h2 className="text-lg font-medium">Privacy requests</h2>
      <p className="mt-1 text-sm opacity-80">
        We use your account ID and sign-in email to handle your request. Send it before deleting your account.
        It stays open until we resolve it.
      </p>
      <div className="mt-3 flex flex-wrap gap-4 text-sm">
        <button type="button" disabled={sending} className="underline" onClick={() => void send("contact")}>
          Contact me about my data
        </button>
        <button type="button" disabled={sending} className="underline" onClick={() => void send("analytics_erasure")}>
          Request deletion of older analytics
        </button>
      </div>
      <p role="status" className="mt-2 text-sm">{sending ? "Sending…" : message}</p>
    </section>
  );
}
