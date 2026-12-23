"use client";

import { Suspense, useState } from "react";
import { BottomSheet } from "@/components/bottom-sheet";
import { ShowingRequestForm } from "@/components/showing-request-form";
import { estimateCashback } from "@/lib/cashback";
import { CASHBACK_VERIFY_NOTE } from "@/lib/copy";
import { formatCad } from "@/lib/format";

export function ListingMobileBooking({
  listingId,
  listingSlug,
  returnTo,
  price,
  status,
  defaultDate,
  defaultTime,
  minDate,
}: {
  listingId: string;
  listingSlug?: string;
  returnTo: string;
  price: number;
  status: string;
  defaultDate?: string;
  defaultTime?: string;
  minDate?: string;
}) {
  const [open, setOpen] = useState(false);
  const cashback = estimateCashback(price).cashback;
  const canBook = status === "ACTIVE";

  return (
    <>
      <div
        className="listing-mobile-cta no-print fixed inset-x-0 z-30 border-t border-forest-900/10 bg-paper/95 px-3 py-2 backdrop-blur lg:hidden"
        style={{ bottom: "calc(var(--bottom-nav) + env(safe-area-inset-bottom))" }}
      >
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="truncate font-serif text-lg text-forest-950">{formatCad(price)}</p>
            <p className="text-xs leading-snug text-forest-800">
              Est. cashback {formatCad(cashback)}. {CASHBACK_VERIFY_NOTE}
            </p>
          </div>
          <button
            type="button"
            className="inline-flex min-h-11 shrink-0 items-center rounded-full bg-forest-700 px-4 text-sm font-semibold text-cream disabled:opacity-60"
            onClick={() => setOpen(true)}
            disabled={!canBook}
          >
            {canBook ? "Request a Showing" : status}
          </button>
        </div>
      </div>
      <BottomSheet open={open} title="Request a showing" onClose={() => setOpen(false)} labelledBy="showing-sheet-title">
        {canBook ? (
          <Suspense fallback={<p className="text-sm text-muted">Loading showing form…</p>}>
            <ShowingRequestForm
              listingId={listingId}
              listingSlug={listingSlug}
              returnTo={returnTo}
              defaultDate={defaultDate}
              defaultTime={defaultTime}
              minDate={minDate}
            />
          </Suspense>
        ) : (
          <p className="text-sm text-forest-900">This sample listing is {status.toLowerCase()} and is not open for showings.</p>
        )}
      </BottomSheet>
    </>
  );
}
