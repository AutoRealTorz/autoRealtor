"use client";

import { useMemo, useState, type ReactNode } from "react";
import { CashbackDisclaimer } from "@/components/cashback-disclaimer";
import { Field, inputClass } from "@/components/ui";
import { CASHBACK_SHARE_PERCENT } from "@/lib/cashback";
import { CALCULATOR_DISCLAIMER } from "@/lib/copy";
import { formatCad } from "@/lib/format";
import {
  DEFAULT_AMORTIZATION_YEARS,
  DEFAULT_DOWN_PAYMENT_PERCENT,
  DEFAULT_MORTGAGE_RATE_PERCENT,
  estimateBuyerMortgage,
  minimumDownPayment,
} from "@/lib/mortgage";

export function MortgageCashbackCalculator({
  price,
  taxesAnnual,
  condoFees,
  commissionRate,
  onCommissionRateChange,
  closingCosts,
}: {
  price: number;
  taxesAnnual: number;
  condoFees: number | null;
  commissionRate: number;
  onCommissionRateChange: (rate: number) => void;
  closingCosts?: number;
}) {
  const minDown = minimumDownPayment(price);
  const [mode, setMode] = useState<"percent" | "amount">("percent");
  const [downAmount, setDownAmount] = useState(Math.round(price * (DEFAULT_DOWN_PAYMENT_PERCENT / 100)));
  const [rate, setRate] = useState(DEFAULT_MORTGAGE_RATE_PERCENT);
  const [years, setYears] = useState<25 | 30>(DEFAULT_AMORTIZATION_YEARS);

  const downPaymentAmount = downAmount;
  const downPaymentPercent = price > 0 ? (downAmount / price) * 100 : 0;

  const result = useMemo(() => {
    try {
      return {
        estimate: estimateBuyerMortgage({
          price,
          downPaymentAmount,
          annualRatePercent: rate,
          amortizationYears: years,
          taxesAnnual,
          condoFees,
          buySideRatePercent: commissionRate,
        }),
        problem: null as string | null,
      };
    } catch (error) {
      return { estimate: null, problem: error instanceof Error ? error.message : "Check the mortgage inputs." };
    }
  }, [price, downPaymentAmount, rate, years, taxesAnnual, condoFees, commissionRate]);

  function syncPercent(next: number) {
    const clamped = Math.min(50, Math.max(5, next));
    setDownAmount(Math.round(price * (clamped / 100)));
  }

  function syncAmount(next: number) {
    const clamped = Math.min(price - 1, Math.max(0, next));
    setDownAmount(clamped);
  }

  const estimate = result.estimate;
  const offset = estimate && closingCosts !== undefined ? Math.min(estimate.cashback.cashback, closingCosts) : estimate?.cashback.cashback;

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">
        Pre-filled with this listing’s asking price of {formatCad(price)}. Payments use Canadian semi-annual compounding.
      </p>
      <div className="flex flex-wrap gap-2">
        <ModeButton active={mode === "percent"} onClick={() => setMode("percent")}>
          Down payment %
        </ModeButton>
        <ModeButton active={mode === "amount"} onClick={() => setMode("amount")}>
          Down payment $
        </ModeButton>
      </div>
      {mode === "percent" ? (
        <SliderField
          label={`Down payment ${downPaymentPercent.toFixed(1)}% · ${formatCad(downPaymentAmount)}`}
          min={5}
          max={50}
          step={0.5}
          value={Math.round(downPaymentPercent * 10) / 10}
          onChange={syncPercent}
        />
      ) : (
        <SliderField
          label={`Down payment ${formatCad(downPaymentAmount)} · ${downPaymentPercent.toFixed(1)}%`}
          min={Math.round(minDown)}
          max={Math.round(price * 0.5)}
          step={1000}
          value={downAmount}
          onChange={syncAmount}
        />
      )}
      <SliderField
        label={`Interest rate ${rate.toFixed(2)}%`}
        min={1}
        max={10}
        step={0.05}
        value={rate}
        onChange={setRate}
      />
      <div>
        <p className="mb-1.5 text-sm font-medium text-forest-900">Amortization</p>
        <div className="flex gap-2">
          {[25, 30].map((option) => (
            <ModeButton key={option} active={years === option} onClick={() => setYears(option as 25 | 30)}>
              {option} years
            </ModeButton>
          ))}
        </div>
        {years === 30 ? (
          <p className="mt-2 text-xs leading-relaxed text-muted">
            A 30-year insured amortization adds a 0.20% CMHC surcharge and is generally limited to eligible first-time buyers
            or newly built homes. Confirm with your lender.
          </p>
        ) : null}
      </div>
      <Field
        label="Estimated buy-side commission (%)"
        hint="Estimate only. Default is 2%. Edit it to match the agreement you expect."
      >
        <input
          className={inputClass}
          inputMode="decimal"
          value={String(commissionRate)}
          onChange={(event) => onCommissionRateChange(Number(event.target.value))}
        />
      </Field>
      {estimate ? (
        <div className="space-y-3">
          <div className="rounded-2xl bg-[#152C22] px-4 py-4 text-cream" aria-live="polite">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#EFC794]">Estimated monthly payment</p>
            <p className="mt-1 font-serif text-4xl text-[#EFC794]">{formatCad(estimate.monthlyTotal)}</p>
            <ul className="mt-3 space-y-1 text-sm text-cream/85">
              <li>Principal and interest {formatCad(estimate.monthlyPrincipalInterest)}</li>
              <li>Property tax {formatCad(estimate.monthlyTax)}</li>
              <li>Home insurance estimate {formatCad(estimate.monthlyInsurance)}</li>
              {estimate.monthlyCondo ? <li>Condo fees {formatCad(estimate.monthlyCondo)}</li> : null}
            </ul>
          </div>
          <div className="rounded-2xl border border-forest-900/10 bg-cream px-4 py-4 text-sm">
            <p className="font-semibold text-forest-950">CMHC mortgage default insurance</p>
            {estimate.cmhc.required && estimate.cmhc.eligible ? (
              <p className="mt-1 text-forest-900">
                {formatCad(estimate.cmhc.premium)} ({(estimate.cmhc.premiumRate * 100).toFixed(2)}% of the loan) added to the
                mortgage. Down payment is under 20%.
              </p>
            ) : estimate.cmhc.reason ? (
              <p className="mt-1 text-forest-900">{estimate.cmhc.reason}</p>
            ) : (
              <p className="mt-1 text-forest-900">Not required at {estimate.downPaymentPercent.toFixed(1)}% down.</p>
            )}
            {downPaymentAmount < minDown ? (
              <p className="mt-2 text-forest-900">Minimum down payment for this price is {formatCad(minDown)}.</p>
            ) : null}
          </div>
          <div className="rounded-2xl border border-[#EFC794] bg-white px-4 py-4">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-gold-700">Estimated Gondova cashback: {CASHBACK_SHARE_PERCENT}% of the buy-side commission</p>
            <p className="mt-1 font-serif text-3xl text-[#152C22]">{formatCad(estimate.cashback.cashback)}</p>
            <p className="mt-2 text-sm text-forest-900">
              {formatCad(estimate.price)} × {estimate.cashback.buySideRatePercent}% × {CASHBACK_SHARE_PERCENT}%. This estimate can offset about{" "}
              {formatCad(offset ?? 0)} of closing costs.
            </p>
          </div>
          <p className="text-xs leading-relaxed text-muted">{CALCULATOR_DISCLAIMER}</p>
          <CashbackDisclaimer />
        </div>
      ) : (
        <p className="text-sm text-muted">{result.problem}</p>
      )}
    </div>
  );
}

function SliderField({
  label,
  min,
  max,
  step,
  value,
  onChange,
}: {
  label: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-forest-900">{label}</span>
      <input
        className="h-11 w-full accent-[#152C22]"
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
      />
      <input
        className={`${inputClass} mt-2`}
        inputMode="decimal"
        value={String(value)}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </label>
  );
}

function ModeButton({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      className={`inline-flex min-h-11 items-center rounded-full px-4 text-sm font-semibold ${
        active ? "bg-[#152C22] text-[#EFC794]" : "bg-white text-forest-800 ring-1 ring-forest-900/15"
      }`}
      onClick={onClick}
    >
      {children}
    </button>
  );
}
