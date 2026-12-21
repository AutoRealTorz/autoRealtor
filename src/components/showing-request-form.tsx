"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { bookShowing } from "@/app/actions/showings";
import { Flash } from "@/components/flash";
import { PhoneOtpFields } from "@/components/phone-otp-fields";
import { TurnstileWidget } from "@/components/turnstile-widget";
import { Field, btnPrimary, inputClass } from "@/components/ui";
import { EXPRESS_ALERT_CONSENT_TEXT } from "@/lib/casl";
import { BROKERAGE_ATTRIBUTION, WWREI_TEXT } from "@/lib/copy";
import { halifaxDateInputValue, nextSharedShowingSlot, showingTimeOptions } from "@/lib/time";

type SessionPayload = {
  session: { role: string; phone?: string | null; phoneVerified?: boolean } | null;
  phoneVerification?: { required: boolean; twilioConfigured: boolean };
};

export function ShowingRequestForm({
  listingId,
  listingSlug,
  returnTo,
  signedInBuyer,
  defaultDate,
  defaultTime,
  minDate,
  error,
  children,
}: {
  listingId?: string;
  listingSlug?: string;
  returnTo: string;
  signedInBuyer?: boolean;
  defaultDate?: string;
  defaultTime?: string;
  minDate?: string;
  error?: string;
  children?: ReactNode;
}) {
  const slot = nextSharedShowingSlot();
  const resolvedDate = defaultDate ?? slot.date;
  const resolvedTime = defaultTime ?? slot.time;
  const resolvedMinDate = minDate ?? halifaxDateInputValue(new Date());
  const searchParams = useSearchParams();
  const idempotencyRef = useRef<HTMLInputElement>(null);
  const [sessionBuyer, setSessionBuyer] = useState(signedInBuyer ?? false);
  const [sessionPhone, setSessionPhone] = useState("");
  const [sessionPhoneVerified, setSessionPhoneVerified] = useState(false);
  const [phoneRequired, setPhoneRequired] = useState(false);
  const [twilioConfigured, setTwilioConfigured] = useState(false);
  const [guestPhone, setGuestPhone] = useState("");
  const [phoneProof, setPhoneProof] = useState("");
  const times = showingTimeOptions();
  const flash = error ?? searchParams.get("error") ?? undefined;
  const signedIn = signedInBuyer ?? sessionBuyer;
  const phoneChanged =
    Boolean(sessionPhone) && guestPhone.replace(/\D/g, "") !== sessionPhone.replace(/\D/g, "");
  const needsPhoneOtp = phoneRequired && (!signedIn || !sessionPhoneVerified || phoneChanged || !sessionPhone);

  useEffect(() => {
    if (idempotencyRef.current && !idempotencyRef.current.value) {
      idempotencyRef.current.value = crypto.randomUUID();
    }
  }, []);

  useEffect(() => {
    fetch("/api/session", { cache: "no-store" })
      .then((response) => response.json())
      .then((body: SessionPayload) => {
        if (signedInBuyer === undefined) {
          setSessionBuyer(body.session?.role === "BUYER");
        }
        setSessionPhone(body.session?.phone ?? "");
        setSessionPhoneVerified(Boolean(body.session?.phoneVerified));
        setGuestPhone(body.session?.phone ?? "");
        setPhoneRequired(Boolean(body.phoneVerification?.required));
        setTwilioConfigured(Boolean(body.phoneVerification?.twilioConfigured));
      })
      .catch(() => {
        if (signedInBuyer === undefined) setSessionBuyer(false);
      });
  }, [signedInBuyer]);

  return (
    <form action={bookShowing} className="mt-4 space-y-4">
      {listingId ? <input type="hidden" name="listingId" value={listingId} /> : null}
      {listingSlug ? <input type="hidden" name="listingSlug" value={listingSlug} /> : null}
      <input type="hidden" name="returnTo" value={returnTo} />
      <input ref={idempotencyRef} type="hidden" name="idempotencyKey" defaultValue="" />
      <input className="hidden" tabIndex={-1} autoComplete="off" name="companyWebsite" />
      <Flash message={flash} />
      {children}
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Preferred date">
          <input className={inputClass} type="date" name="date1" required defaultValue={resolvedDate} min={resolvedMinDate} />
        </Field>
        <Field label="Preferred time">
          <select className={inputClass} name="time1" required defaultValue={resolvedTime}>
            {times.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Second date" hint="Optional">
          <input className={inputClass} type="date" name="date2" min={resolvedMinDate} />
        </Field>
        <Field label="Second time">
          <select className={inputClass} name="time2" defaultValue="">
            <option value="">Any</option>
            {times.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </Field>
      </div>
      {!signedIn ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="First name">
            <input className={inputClass} name="firstName" required autoComplete="given-name" />
          </Field>
          <Field label="Last name">
            <input className={inputClass} name="lastName" required autoComplete="family-name" />
          </Field>
          <Field label="Email">
            <input className={inputClass} type="email" name="email" required autoComplete="email" />
          </Field>
          {!needsPhoneOtp ? (
            <Field label="Mobile">
              <input
                className={inputClass}
                name="phone"
                required
                autoComplete="tel"
                placeholder="902-555-0100"
                value={guestPhone}
                onChange={(event) => setGuestPhone(event.target.value)}
              />
            </Field>
          ) : null}
        </div>
      ) : null}
      {signedIn && phoneRequired && !needsPhoneOtp ? <input type="hidden" name="phone" value={sessionPhone} /> : null}
      {signedIn && needsPhoneOtp ? (
        <PhoneOtpFields
          phone={guestPhone}
          onPhoneChange={setGuestPhone}
          proof={phoneProof}
          onProofChange={setPhoneProof}
          required
          twilioConfigured={twilioConfigured}
        />
      ) : (
        <PhoneOtpFields
          phone={guestPhone}
          onPhoneChange={setGuestPhone}
          proof={phoneProof}
          onProofChange={setPhoneProof}
          required={!signedIn && needsPhoneOtp}
          twilioConfigured={twilioConfigured}
        />
      )}
      <label className="flex min-h-11 items-start gap-3 text-sm leading-relaxed text-forest-900">
        <input className="mt-1 h-5 w-5 shrink-0" type="checkbox" name="wwrei" required />
        <span>{WWREI_TEXT}</span>
      </label>
      <p className="text-xs leading-relaxed text-muted">{BROKERAGE_ATTRIBUTION}</p>
      {!signedIn ? (
        <label className="flex min-h-11 items-start gap-3 text-sm leading-relaxed text-forest-900">
          <input className="mt-1 h-5 w-5 shrink-0" type="checkbox" name="marketingConsent" />
          <span>{EXPRESS_ALERT_CONSENT_TEXT}</span>
        </label>
      ) : null}
      <TurnstileWidget />
      <button className={`${btnPrimary} w-full sm:w-auto`} type="submit" disabled={needsPhoneOtp && !phoneProof}>
        Request a showing
      </button>
      <p className="text-xs leading-relaxed text-muted">
        If you are new, submitting records a buyer account and sends a claim link so you can set a password. You are not
        signed in until that claim is complete. Confirmations are saved in the message log as demo email and text.
      </p>
    </form>
  );
}
