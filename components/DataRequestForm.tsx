"use client";

import { FormEvent, useState } from "react";
import type { DataRequestFormText } from "@/lib/types";

const TYPES = ["access", "correct", "delete", "withdraw", "other"] as const;

/**
 * At the end of the privacy policy: a student asks to see, correct or delete their details, or
 * to withdraw consent. Requests arrive under Leads → Data requests. Every label comes from the CMS.
 */
export function DataRequestForm({ text }: { text: DataRequestFormText }) {
  const options = TYPES.filter((key) => text.types?.[key]?.trim()).map((key) => ({ value: key, label: text.types![key]! }));
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [missing, setMissing] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const name = String(data.get("name") ?? "").trim();
    const phone = String(data.get("phone") ?? "").trim();
    if (!name || !phone) {
      setMissing(true);
      return;
    }
    setMissing(false);
    setStatus("sending");
    try {
      const response = await fetch("/api/data-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          phone,
          email: String(data.get("email") ?? ""),
          requestType: String(data.get("requestType") ?? options[0]?.value ?? "other"),
          details: String(data.get("details") ?? ""),
        }),
      });
      if (!response.ok) throw new Error(String(response.status));
      form.reset();
      setStatus("sent");
    } catch {
      setStatus("error");
    }
  }

  return (
    <section className="contact-form data-request-form" aria-labelledby="data-request-title">
      <div className="contact-form-head">
        <h2 id="data-request-title">{text.title}</h2>
        {text.intro?.trim() ? <p>{text.intro}</p> : null}
      </div>
      {status === "sent" ? (
        <div className="form-success" role="status">
          <p>{text.successText}</p>
        </div>
      ) : (
        <form onSubmit={submit} noValidate>
          <label>
            {text.nameLabel}
            <input name="name" required autoComplete="name" maxLength={120} />
          </label>
          <label>
            {text.phoneLabel}
            <input name="phone" type="tel" required autoComplete="tel" maxLength={40} />
          </label>
          {text.emailLabel?.trim() ? (
            <label>
              {text.emailLabel}
              <input name="email" type="email" autoComplete="email" />
            </label>
          ) : null}
          {options.length ? (
            <label>
              {text.typeLabel}
              <select name="requestType">
                {options.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          <label className="form-wide">
            {text.detailsLabel}
            <textarea name="details" rows={4} maxLength={2000} />
          </label>
          {missing || status === "error" ? (
            <p className="form-error form-wide" role="alert">
              {missing ? text.requiredText : text.errorText}
            </p>
          ) : null}
          <button type="submit" className="button-solid" disabled={status === "sending"} aria-busy={status === "sending"}>
            {text.submitLabel}
            {status === "sending" ? <b className="spinner" aria-hidden="true" /> : null}
          </button>
        </form>
      )}
    </section>
  );
}
