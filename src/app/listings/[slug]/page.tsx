import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { favoriteIdsForSession } from "@/app/actions/favorites";
import { CashbackCalculator } from "@/components/cashback-calculator";
import { FavoriteButton } from "@/components/favorite-button";
import { ListingGallery } from "@/components/listing-gallery";
import { PaymentEstimator } from "@/components/payment-estimator";
import { ShowingRequestForm } from "@/components/showing-request-form";
import { Container, Panel } from "@/components/ui";
import { getSession } from "@/lib/auth";
import { ASSESSMENT_NOTE, BROKERAGE_ATTRIBUTION, IDX_DISCLAIMER, SAMPLE_LISTING_BANNER } from "@/lib/copy";
import { ROLES, queryValue } from "@/lib/domain";
import { formatCad, formatCount } from "@/lib/format";
import { getListingSource } from "@/lib/listings/sample-source";
import { halifaxDateInputValue, nextSharedShowingSlot } from "@/lib/time";

export const metadata: Metadata = { title: "Sample home" };

export default async function ListingDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { slug } = await params;
  const error = queryValue((await searchParams).error);
  const source = getListingSource();
  const listing = await source.getBySlug(slug);
  if (!listing) notFound();
  const comparables = await source.comparables(listing);
  const session = await getSession();
  const savedIds = session?.role === ROLES.BUYER ? await favoriteIdsForSession() : [];
  const slot = nextSharedShowingSlot();
  const returnTo = `/listings/${listing.slug}`;

  return (
    <Container className="py-10">
      <Link className="text-sm font-semibold text-forest-800 underline-offset-4 hover:underline" href="/listings">
        Back to map search
      </Link>
      <div className="mt-6 grid gap-8 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-6">
          <ListingGallery photos={listing.photos} propertyType={listing.propertyType} />
          <p className="rounded-2xl bg-gold-200/80 px-4 py-3 text-sm font-medium text-forest-950">{SAMPLE_LISTING_BANNER}</p>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold-700">
                {listing.neighbourhood} · {listing.city}, {listing.province}
              </p>
              <h1 className="mt-2 font-serif text-4xl tracking-tight text-forest-950 sm:text-5xl">{listing.address}</h1>
              <p className="mt-3 font-serif text-4xl text-forest-800">{formatCad(listing.price)}</p>
            </div>
            <FavoriteButton listingId={listing.id} initialSaved={savedIds.includes(listing.id)} signedIn={session?.role === ROLES.BUYER} />
          </div>
          <p className="text-sm text-forest-900">
            {listing.fakeMlsNumber} · {listing.status} · Listed by {listing.sellerBrokerage}
          </p>
          <p className="max-w-3xl text-base leading-relaxed text-muted">{listing.description}</p>
          <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
            {[
              ["Beds", formatCount(listing.beds)],
              ["Baths", formatCount(listing.baths)],
              ["Size", `${listing.sqft.toLocaleString("en-CA")} sq ft`],
              ["Lot", listing.lotSqft ? `${listing.lotSqft.toLocaleString("en-CA")} sq ft` : "—"],
              ["Type", listing.propertyType],
              ["Built", String(listing.yearBuilt)],
              ["Days on market", String(listing.daysOnMarket)],
              ["Taxes", formatCad(listing.taxesAnnual)],
              ["Assessment", formatCad(listing.assessmentValue)],
              ["Heating", listing.heating],
              ["Water", listing.water],
              ["Sewer", listing.sewer],
              ["Parking", listing.parking],
              ["Basement", listing.basement],
              ["Condo fees", listing.condoFees ? formatCad(listing.condoFees) : "—"],
              ["Sample PID", listing.pidSample],
            ].map(([label, value]) => (
              <div key={label} className="rounded-2xl border border-forest-900/10 bg-white px-3 py-3">
                <dt className="text-xs uppercase tracking-wider text-muted">{label}</dt>
                <dd className="mt-1 font-semibold text-forest-950">{value}</dd>
              </div>
            ))}
          </dl>
          <Panel>
            <h2 className="font-serif text-2xl text-forest-950">Assessment and tax history</h2>
            <p className="mt-2 text-sm text-muted">{ASSESSMENT_NOTE}</p>
            <div className="mt-4 grid gap-6 sm:grid-cols-2">
              <HistoryTable title="Sample assessment" rows={listing.assessmentHistory} />
              <HistoryTable title="Sample property tax" rows={listing.taxHistory} />
            </div>
          </Panel>
          <Panel>
            <h2 className="font-serif text-2xl text-forest-950">Price and listing history</h2>
            <ul className="mt-4 space-y-2 text-sm">
              {listing.priceHistory.map((event) => (
                <li key={`${event.date}-${event.event}`} className="flex justify-between gap-3 border-b border-forest-900/5 py-2">
                  <span>
                    {event.date} · {event.event}
                  </span>
                  <span className="font-semibold">{formatCad(event.price)}</span>
                </li>
              ))}
            </ul>
          </Panel>
          <Panel>
            <h2 className="font-serif text-2xl text-forest-950">Nearby sample comparables</h2>
            <ul className="mt-4 space-y-3">
              {comparables.map((item) => (
                <li key={item.id}>
                  <Link className="font-semibold text-forest-800 underline-offset-4 hover:underline" href={`/listings/${item.slug}`}>
                    {item.address}
                  </Link>
                  <p className="text-sm text-muted">
                    {formatCad(item.price)} · {item.neighbourhood} · {item.sellerBrokerage}
                  </p>
                </li>
              ))}
            </ul>
          </Panel>
          <p className="text-xs leading-relaxed text-muted">{IDX_DISCLAIMER}</p>
          <p className="text-xs leading-relaxed text-muted">{BROKERAGE_ATTRIBUTION}</p>
        </div>
        <div className="space-y-5">
          <Panel>
            <h2 className="font-serif text-3xl text-forest-950">Request a showing</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Pick preferred times. A licensed realtor who covers {listing.neighbourhood} can accept from the dispatch board.
            </p>
            {listing.status === "ACTIVE" ? (
              <ShowingRequestForm
                listingId={listing.id}
                returnTo={returnTo}
                signedInBuyer={session?.role === ROLES.BUYER}
                defaultDate={slot.date}
                defaultTime={slot.time}
                minDate={halifaxDateInputValue(new Date())}
                error={error}
              />
            ) : (
              <p className="mt-4 text-sm text-forest-900">This sample listing is {listing.status.toLowerCase()} and is not open for showings.</p>
            )}
          </Panel>
          <Panel>
            <h2 className="font-serif text-2xl text-forest-950">Monthly payment and closing costs</h2>
            <div className="mt-4">
              <PaymentEstimator
                price={listing.price}
                taxesAnnual={listing.taxesAnnual}
                condoFees={listing.condoFees}
                assessmentValue={listing.assessmentValue}
                municipality={listing.municipality}
              />
            </div>
          </Panel>
          <Panel>
            <h2 className="font-serif text-2xl text-forest-950">Buyer cashback estimate</h2>
            <div className="mt-4">
              <CashbackCalculator initialPrice={listing.price} />
            </div>
            <p className="mt-3 text-sm">
              <Link className="font-semibold text-forest-800 underline-offset-4 hover:underline" href="/cashback/terms">
                Read the rebate terms
              </Link>
            </p>
          </Panel>
        </div>
      </div>
    </Container>
  );
}

function HistoryTable({ title, rows }: { title: string; rows: { year: number; value: number }[] }) {
  return (
    <div>
      <h3 className="text-sm font-semibold text-forest-950">{title}</h3>
      <table className="mt-2 w-full text-left text-sm">
        <tbody>
          {rows.map((row) => (
            <tr key={row.year} className="border-b border-forest-900/5">
              <td className="py-1.5">{row.year}</td>
              <td className="py-1.5 text-right font-semibold">{formatCad(row.value)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
