import type { ReactNode } from "react";
import { bookShowing } from "@/app/actions/showings";
import { Flash } from "@/components/flash";
import { Field, btnPrimary, inputClass } from "@/components/ui";
import { WWREI_TEXT } from "@/lib/copy";
import { showingTimeOptions } from "@/lib/time";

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
  signedInBuyer: boolean;
  defaultDate: string;
  defaultTime: string;
  minDate: string;
  error?: string;
  children?: ReactNode;
}) {
  const times = showingTimeOptions();
  return (
    <form action={bookShowing} className="mt-4 space-y-4">
      {listingId ? <input type="hidden" name="listingId" value={listingId} /> : null}
      <input type="hidden" name="returnTo" value={returnTo} />
      <Flash message={error} />
      {children}
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Preferred date">
          <input className={inputClass} type="date" name="date1" required defaultValue={defaultDate} min={minDate} />
        </Field>
        <Field label="Preferred time">
          <select className={inputClass} name="time1" required defaultValue={defaultTime}>
            {times.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Second date" hint="Optional">
          <input className={inputClass} type="date" name="date2" min={minDate} />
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
      {!signedInBuyer ? (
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
      <label className="flex items-start gap-2 text-sm leading-relaxed text-forest-900">
        <input className="mt-1" type="checkbox" name="wwrei" required />
        <span>{WWREI_TEXT}</span>
      </label>
      {!signedInBuyer ? (
        <label className="flex items-start gap-2 text-sm leading-relaxed text-forest-900">
          <input className="mt-1" type="checkbox" name="marketingConsent" />
          <span>Optional: send me occasional home matches. Transactional showing messages do not need this box.</span>
        </label>
      ) : null}
      <button className={btnPrimary} type="submit">
        Request a showing
      </button>
      <p className="text-xs leading-relaxed text-muted">
        If you are new, submitting creates your buyer account and signs you in. A confirmation is saved in your message log
        and recorded as a demo email and text.
      </p>
    </form>
  );
}
