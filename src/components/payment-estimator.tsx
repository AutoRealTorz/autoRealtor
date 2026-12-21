"use client";

import { useState } from "react";
import { Field, inputClass } from "@/components/ui";
import { CALCULATOR_DISCLAIMER } from "@/lib/copy";
import { NS_DTT_SCHEDULE_NOTE, estimateClosingCosts, estimateMortgage } from "@/lib/closing";
import { formatCad } from "@/lib/format";
import { NS_MUNICIPALITIES, findNsMunicipality } from "@/lib/ns-dtt";

export function PaymentEstimator({
  price,
  taxesAnnual,
  condoFees,
  assessmentValue,
  municipality,
}: {
  price: number;
  taxesAnnual: number;
  condoFees: number | null;
  assessmentValue: number;
  municipality: string;
}) {
  const [down, setDown] = useState("20");
  const [rate, setRate] = useState("4.89");
  const [years, setYears] = useState("25");
  const [municipalityName, setMunicipalityName] = useState(
    findNsMunicipality(municipality)?.name ?? "Halifax Regional Municipality",
  );

  let mortgage = null;
  let closing = null;
  let problem: string | null = null;
  try {
    mortgage = estimateMortgage({
      price,
      downPaymentPercent: Number(down),
      annualRatePercent: Number(rate),
      amortizationYears: Number(years),
      taxesAnnual,
      condoFees,
    });
    closing = estimateClosingCosts({ price, assessmentValue, municipality: municipalityName });
  } catch (error) {
    problem = error instanceof Error ? error.message : "Check the payment inputs.";
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Down payment %" invalid={Boolean(problem)}>
          <input className={inputClass} value={down} onChange={(event) => setDown(event.target.value)} />
        </Field>
        <Field label="Rate %" invalid={Boolean(problem)}>
          <input className={inputClass} value={rate} onChange={(event) => setRate(event.target.value)} />
        </Field>
        <Field label="Amortization (years)" invalid={Boolean(problem)}>
          <input className={inputClass} value={years} onChange={(event) => setYears(event.target.value)} />
        </Field>
      </div>
      <Field label="Municipality for deed transfer tax" hint="Nova Scotia has 49 municipal rates.">
        <select className={inputClass} value={municipalityName} onChange={(event) => setMunicipalityName(event.target.value)}>
          {NS_MUNICIPALITIES.map((item) => (
            <option key={item.name} value={item.name}>
              {item.name} · {(item.rate * 100).toFixed(2)}%
            </option>
          ))}
        </select>
      </Field>
      {mortgage && closing ? (
        <div className="space-y-3 text-sm" aria-live="polite">
          <p className="font-serif text-3xl text-forest-950">{formatCad(mortgage.monthlyTotal)} / month</p>
          <ul className="space-y-1 text-forest-900">
            <li>Principal and interest {formatCad(mortgage.monthlyPrincipalInterest)}</li>
            <li>Property tax {formatCad(mortgage.monthlyTax)}</li>
            <li>Insurance estimate {formatCad(mortgage.monthlyInsurance)}</li>
            {mortgage.monthlyCondo ? <li>Condo fees {formatCad(mortgage.monthlyCondo)}</li> : null}
          </ul>
          <div className="rounded-2xl bg-forest-950 px-4 py-4 text-cream">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-gold-300">Nova Scotia closing costs</p>
            <p className="mt-1 font-serif text-3xl text-gold-200">{formatCad(closing.total)}</p>
            <ul className="mt-3 space-y-1 text-sm text-cream/85">
              <li>
                Deed transfer tax ({(closing.deedTransferRate * 100).toFixed(2)}% of {formatCad(closing.taxableAmount)}){" "}
                {formatCad(closing.deedTransferTax)}
              </li>
              <li>Legal fees estimate {formatCad(closing.legalFees)}</li>
              <li>Title insurance estimate {formatCad(closing.titleInsurance)}</li>
              <li>Registration estimate {formatCad(closing.registration)}</li>
              <li>Inspection estimate {formatCad(closing.inspection)}</li>
            </ul>
          </div>
          <p className="text-xs leading-relaxed text-muted">
            {CALCULATOR_DISCLAIMER} {NS_DTT_SCHEDULE_NOTE} Halifax Regional Municipality uses the greater of price or sample
            assessment; other municipalities use the sale price in this estimate. Confirm rates, legal fees, and mortgage
            numbers with your lawyer and lender.
          </p>
        </div>
      ) : (
        <p className="text-sm text-danger" role="alert" aria-live="polite">
          {problem}
        </p>
      )}
    </div>
  );
}
