import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CashbackCalculator } from "@/components/cashback-calculator";
import { ListingFavorite } from "@/components/listing-favorite";
import { ListingGallery } from "@/components/listing-gallery";
import { ListingMobileBooking } from "@/components/listing-mobile-booking";
import { PaymentEstimator } from "@/components/payment-estimator";
import { ShowingRequestForm } from "@/components/showing-request-form";
import { Container, Panel } from "@/components/ui";
import { brandOgImage } from "@/lib/brand";
import { ASSESSMENT_NOTE, BROKERAGE_ATTRIBUTION, IDX_DISCLAIMER, SAMPLE_LISTING_BANNER } from "@/lib/copy";
import { formatCad, formatCount } from "@/lib/format";
import { prisma } from "@/lib/db";
import { getCachedComparables, getCachedListingBySlug } from "@/lib/public-cache";
import { halifaxDateInputValue, nextSharedShowingSlot } from "@/lib/time";

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  try {
    const listing = await getCachedListingBySlug(slug);
    if (!listing) return { title: "Sample home" };
    const title = listing.address;
    const description = `Sample ${listing.propertyType.toLowerCase()} in ${listing.neighbourhood}, ${listing.city}. Fictional Gondova demo listing, not for sale.`;
    return {
      title,
      description,
      openGraph: {
        title: `${title} · Gondova`,
        description,
        url: `https://gondova.ca/listings/${listing.slug}`,
        images: [brandOgImage],
      },
      twitter: { title: `${title} · Gondova`, description, images: [brandOgImage.url] },
    };
  } catch {
    return { title: "Sample home" };
  }
}

export async function generateStaticParams() {
  try {
    const listings = await prisma.listing.findMany({ select: { slug: true }, take: 500 });
    return listings.map((listing) => ({ slug: listing.slug }));
  } catch (error) {
    console.error("Skipping listing static params because the database is not ready.", error);
    return [];
  }
}

export default async function ListingDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const listing = await getCachedListingBySlug(slug);
  if (!listing) notFound();
  const comparables = await getCachedComparables(listing.id);
  const returnTo = `/listings/${listing.slug}`;
  const slot = nextSharedShowingSlot();
  const minDate = halifaxDateInputValue(new Date());

  return (
    <Container className="overflow-x-hidden py-6 pb-36 lg:py-10 lg:pb-10">
      <Link className="inline-flex min-h-11 items-center text-sm font-semibold text-forest-800 underline-offset-4 hover:underline" href="/listings">
        Back to map search
      </Link>
      <div className="mt-4 grid min-w-0 gap-8 lg:mt-6 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="min-w-0 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold-700">
                {listing.neighbourhood} · {listing.city}, {listing.province}
              </p>
              <h1 className="mt-2 font-serif text-3xl tracking-tight text-forest-950 sm:text-5xl">{listing.address}</h1>
              <p className="mt-3 font-serif text-3xl text-forest-800 sm:text-4xl">{formatCad(listing.price)}</p>
              <p className="mt-2 text-sm text-muted">
                {formatCount(listing.beds)} bd · {formatCount(listing.baths)} ba · {listing.sqft.toLocaleString("en-CA")} sq ft · {listing.propertyType}
              </p>
            </div>
            <ListingFavorite listingId={listing.id} />
          </div>
          <ListingGallery photos={listing.photos} propertyType={listing.propertyType} />
          <p className="rounded-2xl bg-gold-200/80 px-4 py-3 text-sm font-medium text-forest-950">{SAMPLE_LISTING_BANNER}</p>
          <p className="text-sm text-forest-900">
            Sample ID {listing.fakeMlsNumber} · {listing.status} · Listed by {listing.sellerBrokerage}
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
              <div key={label} className="min-w-0 rounded-2xl border border-forest-900/10 bg-white px-3 py-3">
                <dt className="text-xs uppercase tracking-wider text-muted">{label}</dt>
                <dd className="mt-1 break-words font-semibold text-forest-950">{value}</dd>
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
                  <span className="min-w-0 break-words">
                    {event.date} · {event.event}
                  </span>
                  <span className="shrink-0 font-semibold">{formatCad(event.price)}</span>
                </li>
              ))}
            </ul>
          </Panel>
          <div className="space-y-5 lg:hidden">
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
        <div className="hidden space-y-5 lg:block">
          <Panel>
            <h2 className="font-serif text-3xl text-forest-950">Request a showing</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Pick preferred times. A licensed agent who covers {listing.neighbourhood} can accept from the dispatch board.
            </p>
            {listing.status === "ACTIVE" ? (
              <Suspense fallback={<p className="mt-4 text-sm text-muted">Loading showing form…</p>}>
                <ShowingRequestForm
                  listingId={listing.id}
                  listingSlug={listing.slug}
                  returnTo={returnTo}
                  defaultDate={slot.date}
                  defaultTime={slot.time}
                  minDate={minDate}
                />
              </Suspense>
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
      <ListingMobileBooking
        listingId={listing.id}
        listingSlug={listing.slug}
        returnTo={returnTo}
        price={listing.price}
        status={listing.status}
        defaultDate={slot.date}
        defaultTime={slot.time}
        minDate={minDate}
      />
    </Container>
  );
}

function HistoryTable({ title, rows }: { title: string; rows: { year: number; value: number }[] }) {
  return (
    <div className="min-w-0">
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
