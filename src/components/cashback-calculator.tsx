"use client";

import { useState } from "react";
import { CashbackDisclaimer } from "@/components/cashback-disclaimer";
import { btnPrimary, Field, inputClass } from "@/components/ui";
import {
  CASHBACK_SHARE_PERCENT,
  DEFAULT_BUY_SIDE_COMMISSION_PERCENT,
  estimateCashback,
  type CashbackEstimate,
} from "@/lib/cashback";
import { formatCad } from "@/lib/format";

export function CashbackCalculator({
  initialPrice,
  initialRate = DEFAULT_BUY_SIDE_COMMISSION_PERCENT,
  saveAction,
  journeyId,
}: {
  initialPrice: number;
  initialRate?: number;
  saveAction?: (formData: FormData) => void | Promise<void>;
  journeyId?: string;
}) {
  const [priceText, setPriceText] = useState(String(initialPrice));
  const [rateText, setRateText] = useState(String(initialRate));

  let estimate: CashbackEstimate | null = null;
  let problem: string | null = null;
  if (priceText.trim() === "" || rateText.trim() === "") {
    problem = "Enter a price and a buy-side rate.";
  } else {
    try {
      estimate = estimateCashback(Number(priceText), Number(rateText));
    } catch (error) {
      problem = error instanceof Error ? error.message : "Enter a valid estimate.";
    }
  }

  const fields = (
    <>
      {journeyId ? <input type="hidden" name="journeyId" value={journeyId} /> : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Purchase price (CAD)"
          hint="Whole dollars are stored on a purchase file."
          invalid={Boolean(problem)}
        >
          <input
            className={inputClass}
            name="price"
            inputMode="decimal"
            value={priceText}
            onChange={(event) => setPriceText(event.target.value)}
          />
        </Field>
        <Field
          label="Buy-side commission (%)"
          hint="Default is 2. Edit it to match the agreement you expect."
          invalid={Boolean(problem)}
        >
          <input
            className={inputClass}
            name="rate"
            inputMode="decimal"
            value={rateText}
            onChange={(event) => setRateText(event.target.value)}
          />
        </Field>
      </div>
      <div className="rounded-2xl bg-forest-950 px-4 py-4 text-cream" aria-live="polite">
        {estimate ? (
          <>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-gold-300">Estimated buyer cashback</p>
            <p className="mt-1 font-serif text-4xl text-gold-200">{formatCad(estimate.cashback)}</p>
            <p className="mt-2 text-sm text-gold-200/90">
              {formatCad(estimate.price)} × {estimate.buySideRatePercent}% × {CASHBACK_SHARE_PERCENT}%
            </p>
            <p className="mt-1 text-sm text-cream/80">
              Buy-side commission {formatCad(estimate.commission)}. The buyer share in this demo is {CASHBACK_SHARE_PERCENT}% of that.
            </p>
          </>
        ) : (
          <p className="text-sm text-gold-200">{problem}</p>
        )}
      </div>
      <CashbackDisclaimer />
      {saveAction ? (
        <button className={btnPrimary} type="submit">
          Save on this purchase
        </button>
      ) : null}
    </>
  );

  if (saveAction) {
    return (
      <form id="estimate" action={saveAction} className="space-y-4">
        {fields}
      </form>
    );
  }

  return (
    <div id="estimate" className="space-y-4">
      {fields}
    </div>
  );
}
