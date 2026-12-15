import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { bookShowing } from "@/app/actions/showings";
import { CashbackCalculator } from "@/components/cashback-calculator";
import { Flash } from "@/components/flash";
import { HomeMark } from "@/components/marks";
import { Container, PageIntro, Panel, btnPrimary } from "@/components/ui";
import { WhenFields } from "@/components/when-fields";
import { getSession } from "@/lib/auth";
import { SAMPLE_LISTING_BANNER } from "@/lib/copy";
import { prisma } from "@/lib/db";
import { ROLES, queryValue } from "@/lib/domain";
import { formatCad, formatCount } from "@/lib/format";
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
  const listing = await prisma.listing.findUnique({ where: { slug } });
  if (!listing) notFound();
  const session = await getSession();
  const slot = nextSharedShowingSlot();
  const returnTo = `/listings/${listing.slug}`;

  return (
    <Container className="py-12">
      <Link className="text-sm font-semibold text-forest-800 underline-offset-4 hover:underline" href="/listings">
        All sample homes
      </Link>
      <div className="mt-6 grid gap-8 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="order-2 lg:order-1">
          <div className="overflow-hidden rounded-3xl border border-forest-900/10 bg-forest-800">
            <HomeMark type={listing.propertyType} />
          </div>
          <p className="mt-5 rounded-2xl bg-gold-200/80 px-4 py-3 text-sm font-medium text-forest-950">
            {SAMPLE_LISTING_BANNER}
          </p>
          <PageIntro
            className="mt-6"
            eyebrow={`${listing.neighbourhood} · ${listing.city}, ${listing.province}`}
            title={listing.address}
            lede={listing.description}
          />
          <dl className="mt-6 grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
            {[
              ["Price", formatCad(listing.price)],
              ["Beds", formatCount(listing.beds)],
              ["Baths", formatCount(listing.baths)],
              ["Size", `${listing.sqft.toLocaleString("en-CA")} sq ft`],
              ["Type", listing.propertyType],
              ["Built", String(listing.yearBuilt)],
              ["Sample id", listing.fakeMlsNumber],
              ["Postal", listing.postalCode],
            ].map(([label, value]) => (
              <div key={label} className="rounded-2xl border border-forest-900/10 bg-white px-3 py-3">
                <dt className="text-xs uppercase tracking-wider text-muted">{label}</dt>
                <dd className="mt-1 font-semibold text-forest-950">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="order-1 space-y-5 lg:order-2">
          <Panel>
            <h2 className="font-serif text-3xl text-forest-950">Book a showing</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              The visit is offered to the highest-rated active realtor who serves {listing.neighbourhood} and is free
              for the full hour.
            </p>
            <Flash message={error} />
            {session?.role === ROLES.BUYER ? (
              <form action={bookShowing} className="mt-4 space-y-4">
                <input type="hidden" name="listingId" value={listing.id} />
                <input type="hidden" name="returnTo" value={returnTo} />
                <WhenFields date={slot.date} time={slot.time} minDate={halifaxDateInputValue(new Date())} />
                <button className={btnPrimary} type="submit">
                  Request this showing
                </button>
              </form>
            ) : (
              <p className="mt-4 text-sm leading-relaxed text-forest-900">
                Sign in with a buyer account to send this request.{" "}
                <Link className="font-semibold underline-offset-4 hover:underline" href={`/login?next=${returnTo}`}>
                  Sign in
                </Link>
              </p>
            )}
          </Panel>
          <Panel>
            <h2 className="font-serif text-2xl text-forest-950">Cashback estimate</h2>
            <div className="mt-4">
              <CashbackCalculator initialPrice={listing.price} />
            </div>
          </Panel>
        </div>
      </div>
    </Container>
  );
}
