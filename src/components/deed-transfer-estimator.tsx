"use client";

import { useMemo, useState } from "react";
import { Field, inputClass } from "@/components/ui";
import {
  DTT_SCHEDULE_LABEL,
  detectNsMunicipality,
  estimateDeedTransferClosing,
  NS_MUNICIPALITIES,
} from "@/lib/deed-transfer";
import { CALCULATOR_DISCLAIMER, CASHBACK_VERIFY_NOTE } from "@/lib/copy";
import { formatCad } from "@/lib/format";
import { CASHBACK_ELIGIBILITY_NOTE } from "@/lib/trust-content";

export function DeedTransferEstimator({
  price,
  municipality,
  city,
  assessmentValue,
  commissionRate,
}: {
  price: number;
  municipality: string;
  city: string;
  assessmentValue: number;
  commissionRate: number;
}) {
  const detected = detectNsMunicipality({ municipality, city });
  const [municipalityId, setMunicipalityId] = useState(detected.id);
  const [nonResident, setNonResident] = useState(false);

  const estimate = useMemo(() => {
    try {
      return estimateDeedTransferClosing({
        price,
        municipality,
        city,
        municipalityId,
        buySideRatePercent: commissionRate,
        nonResident,
        assessmentValue,
      });
    } catch {
      return null;
    }
  }, [price, municipality, city, municipalityId, commissionRate, nonResident, assessmentValue]);

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">
        {estimate?.overridden
          ? `Showing ${estimate.municipality.name}. This listing was detected as ${detected.name}.`
          : `Auto-detected ${detected.name} from this listing. Override the municipality if the home sits across a boundary.`}
      </p>
      <Field label="Municipality" hint="Deed transfer tax follows the property, not the buyer’s home address.">
        <select className={inputClass} value={municipalityId} onChange={(event) => setMunicipalityId(event.target.value)}>
          {NS_MUNICIPALITIES.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name} · {(item.rate * 100).toFixed(2).replace(/\.00$/, "")}%
            </option>
          ))}
        </select>
      </Field>
      <label className="flex min-h-11 items-start gap-3 text-sm text-forest-900">
        <input
          className="mt-1"
          type="checkbox"
          checked={nonResident}
          onChange={(event) => setNonResident(event.target.checked)}
        />
        <span>
          Buyer is not a Nova Scotia resident and is not moving here within 12 months. Adds the 10% provincial non-resident
          deed transfer tax.
        </span>
      </label>
      {estimate ? (
        <div className="space-y-3">
          <div className="rounded-2xl bg-[#152C22] px-4 py-4 text-cream" aria-live="polite">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#EFC794]">Estimated closing cash needed</p>
            <p className="mt-1 font-serif text-4xl text-[#EFC794]">{formatCad(estimate.closingCashNeeded)}</p>
            <p className="mt-2 text-sm text-cream/85">
              Deed transfer tax, legal, title, registration, and inspection estimates, minus estimated Gondova cashback.
            </p>
          </div>
          <ul className="space-y-1 text-sm text-forest-900">
            <li>
              {estimate.municipality.name} deed transfer tax ({(estimate.deedTransferRate * 100).toFixed(2).replace(/\.00$/, "")}% of{" "}
              {formatCad(price)}) {formatCad(estimate.deedTransferTax)}
            </li>
            {estimate.nonResidentTax ? <li>Non-resident provincial deed transfer tax {formatCad(estimate.nonResidentTax)}</li> : null}
            <li>Legal fees estimate {formatCad(estimate.legalFees)}</li>
            <li>Title insurance estimate {formatCad(estimate.titleInsurance)}</li>
            <li>Registration estimate {formatCad(estimate.registration)}</li>
            <li>Inspection estimate {formatCad(estimate.inspection)}</li>
            <li>Closing costs before cashback {formatCad(estimate.closingCosts)}</li>
            <li>Estimated Gondova cashback offset −{formatCad(estimate.cashbackOffset)}</li>
          </ul>
          {estimate.overridden ? (
            <p className="text-xs text-muted">Using the municipality you selected instead of {estimate.detectedMunicipality.name}.</p>
          ) : null}
          <p className="text-xs leading-relaxed text-muted">
            {CALCULATOR_DISCLAIMER} {DTT_SCHEDULE_LABEL}. Confirm the rate, exemptions, and legal fees with your lawyer.{" "}
            {CASHBACK_VERIFY_NOTE} {CASHBACK_ELIGIBILITY_NOTE}
          </p>
        </div>
      ) : (
        <p className="text-sm text-muted">Enter a valid listing price to estimate deed transfer tax.</p>
      )}
    </div>
  );
}
