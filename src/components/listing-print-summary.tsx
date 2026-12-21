import { estimateCashback } from "@/lib/cashback";
import { estimateClosingCosts, estimateMortgage } from "@/lib/closing";
import { formatCad, formatCount } from "@/lib/format";
import type { ListingDetail } from "@/lib/listings/types";

export function ListingPrintSummary({ listing }: { listing: ListingDetail }) {
  const cashback = estimateCashback(listing.price);
  const closing = estimateClosingCosts({
    price: listing.price,
    assessmentValue: listing.assessmentValue,
    municipality: listing.municipality,
  });
  const mortgage = estimateMortgage({
    price: listing.price,
    downPaymentPercent: 20,
    annualRatePercent: 4.89,
    amortizationYears: 25,
    taxesAnnual: listing.taxesAnnual,
    condoFees: listing.condoFees,
  });

  return (
    <section className="print-only print-keep mt-6 rounded-3xl border border-forest-900/10 p-5">
      <h2 className="font-serif text-2xl text-forest-950">Buyer summary</h2>
      <p className="mt-2 text-sm text-muted">
        Printed from Gondova. Sample listing, not for sale. Estimates only.
      </p>
      <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
        <div>
          <dt className="text-xs uppercase tracking-wider text-muted">Address</dt>
          <dd className="font-semibold">{listing.address}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-wider text-muted">Price</dt>
          <dd className="font-semibold">{formatCad(listing.price)}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-wider text-muted">Home</dt>
          <dd className="font-semibold">
            {formatCount(listing.beds)} bd · {formatCount(listing.baths)} ba · {listing.sqft.toLocaleString("en-CA")} sq ft
          </dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-wider text-muted">Estimated cashback</dt>
          <dd className="font-semibold">{formatCad(cashback.cashback)}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-wider text-muted">Deed transfer tax estimate</dt>
          <dd className="font-semibold">{formatCad(closing.deedTransferTax)}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-wider text-muted">Closing costs estimate</dt>
          <dd className="font-semibold">{formatCad(closing.total)}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-wider text-muted">Monthly payment estimate</dt>
          <dd className="font-semibold">{formatCad(mortgage.monthlyTotal)}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-wider text-muted">Sample ID</dt>
          <dd className="font-semibold">{listing.fakeMlsNumber}</dd>
        </div>
      </dl>
    </section>
  );
}
