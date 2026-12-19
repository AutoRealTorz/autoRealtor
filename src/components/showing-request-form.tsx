"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { bookShowing } from "@/app/actions/showings";
import { Flash } from "@/components/flash";
import { Field, btnPrimary, inputClass } from "@/components/ui";
import { EXPRESS_ALERT_CONSENT_TEXT } from "@/lib/casl";
import { WWREI_TEXT } from "@/lib/copy";
import { halifaxDateInputValue, nextSharedShowingSlot, showingTimeOptions } from "@/lib/time";

export function ShowingRequestForm({
  listingId,
  returnTo,
  signedInBuyer,
  defaultDate,
  defaultTime,
  minDate,
  error,
  children,
}: {
  listingId?: string;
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
  const [sessionBuyer, setSessionBuyer] = useState(signedInBuyer ?? false);
  const times = showingTimeOptions();
  const flash = error ?? searchParams.get("error") ?? undefined;
  const signedIn = signedInBuyer ?? sessionBuyer;

  useEffect(() => {
    if (signedInBuyer !== undefined) return;
    fetch("/api/session", { cache: "no-store" })
      .then((response) => response.json())
      .then((body: { session: { role: string } | null }) => {
        setSessionBuyer(body.session?.role === "BUYER");
      })
      .catch(() => setSessionBuyer(false));
  }, [signedInBuyer]);

  return (
    <form action={bookShowing} className="mt-4 space-y-4">
      {listingId ? <input type="hidden" name="listingId" value={listingId} /> : null}
      <input type="hidden" name="returnTo" value={returnTo} />
      <input type="hidden" name="idempotencyKey" value={crypto.randomUUID()} />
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
          <Field label="Mobile">
            <input className={inputClass} name="phone" required autoComplete="tel" placeholder="902-555-0100" />
          </Field>
        </div>
      ) : null}
      <label className="flex min-h-11 items-start gap-3 text-sm leading-relaxed text-forest-900">
        <input className="mt-1 h-5 w-5 shrink-0" type="checkbox" name="wwrei" required />
        <span>{WWREI_TEXT}</span>
      </label>
      {!signedIn ? (
        <label className="flex min-h-11 items-start gap-3 text-sm leading-relaxed text-forest-900">
          <input className="mt-1 h-5 w-5 shrink-0" type="checkbox" name="marketingConsent" />
          <span>{EXPRESS_ALERT_CONSENT_TEXT}</span>
        </label>
      ) : null}
      <button className={`${btnPrimary} w-full sm:w-auto`} type="submit">
        Request a showing
      </button>
      <p className="text-xs leading-relaxed text-muted">
        If you are new, submitting records a buyer account and sends a claim link so you can set a password. You are not
        signed in until that claim is complete. Confirmations are saved in the message log as demo email and text.
      </p>
    </form>
  );
}
