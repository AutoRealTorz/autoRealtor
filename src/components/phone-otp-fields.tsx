"use client";

import { useState } from "react";
import { Field, btnGhost, inputClass } from "@/components/ui";

export function PhoneOtpFields({
  phone,
  onPhoneChange,
  proof,
  onProofChange,
  required,
  twilioConfigured,
  disabled,
}: {
  phone: string;
  onPhoneChange: (value: string) => void;
  proof: string;
  onProofChange: (value: string) => void;
  required: boolean;
  twilioConfigured: boolean;
  disabled?: boolean;
}) {
  const [code, setCode] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [demoCode, setDemoCode] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!required) {
    if (twilioConfigured) return null;
    return (
      <p className="text-xs leading-relaxed text-muted">
        SMS verification ready (connect Twilio to enforce). Showing requests still go through in this demo.
      </p>
    );
  }

  async function sendCode() {
    setBusy(true);
    setStatus(null);
    onProofChange("");
    try {
      const response = await fetch("/api/verify/phone/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone }),
      });
      const body = (await response.json()) as { error?: string; demoCode?: string };
      if (!response.ok) {
        setStatus(body.error || "Could not send a verification code.");
        return;
      }
      setDemoCode(body.demoCode ?? null);
      setStatus("A 6-digit code is on its way. It expires in 10 minutes.");
    } catch {
      setStatus("Could not send a verification code.");
    } finally {
      setBusy(false);
    }
  }

  async function checkCode() {
    setBusy(true);
    setStatus(null);
    try {
      const response = await fetch("/api/verify/phone/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, code }),
      });
      const body = (await response.json()) as { error?: string; proof?: string };
      if (!response.ok || !body.proof) {
        onProofChange("");
        setStatus(body.error || "That verification code is not valid.");
        return;
      }
      onProofChange(body.proof);
      setStatus("Mobile number verified.");
    } catch {
      setStatus("That verification code is not valid.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3 rounded-2xl border border-forest-900/10 bg-cream/60 p-3">
      <Field label="Mobile" hint="We send a 6-digit code before the showing request is accepted.">
        <input
          className={inputClass}
          name="phone"
          required
          autoComplete="tel"
          placeholder="902-980-0070"
          value={phone}
          disabled={disabled}
          onChange={(event) => {
            onPhoneChange(event.target.value);
            onProofChange("");
          }}
        />
      </Field>
      <input type="hidden" name="phoneProof" value={proof} />
      <div className="flex flex-wrap gap-2">
        <button className={btnGhost} type="button" onClick={sendCode} disabled={busy || !phone.trim()}>
          Send code
        </button>
      </div>
      <Field label="SMS code">
        <input
          className={inputClass}
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          value={code}
          onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
        />
      </Field>
      <button className={btnGhost} type="button" onClick={checkCode} disabled={busy || code.length !== 6}>
        Verify code
      </button>
      {demoCode ? <p className="text-xs text-forest-800">Demo code: {demoCode}</p> : null}
      {status ? (
        <p className="text-xs leading-relaxed text-forest-900" role="status" aria-live="polite">
          {status}
        </p>
      ) : null}
      {proof ? (
        <p className="text-xs font-semibold text-forest-800" role="status" aria-live="polite">
          This mobile number is verified for this request.
        </p>
      ) : null}
    </div>
  );
}
