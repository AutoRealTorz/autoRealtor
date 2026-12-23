import type { Metadata } from "next";
import Link from "next/link";
import { ListingCard } from "@/components/listing-card";
import { Container, btnGold, btnLight } from "@/components/ui";
import { CASHBACK_SHARE_PERCENT, estimateCashback } from "@/lib/cashback";
import { CASHBACK_VERIFY_NOTE } from "@/lib/copy";
import { formatCad } from "@/lib/format";
import { getCachedFeaturedListings } from "@/lib/public-cache";
import type { ListingSummary } from "@/lib/listings/types";

export const metadata: Metadata = { title: "Halifax home showings" };
export const revalidate = 60;

export default async function HomePage() {
  let featured: ListingSummary[] = [];
  let databaseReady = true;
  try {
    featured = await getCachedFeaturedListings();
  } catch {
    databaseReady = false;
  }

  const example = estimateCashback(689_000);

  return (
    <>
      <section className="bg-forest-950 text-cream">
        <Container className="grid items-center gap-8 py-10 lg:grid-cols-[1.15fr_0.85fr] lg:gap-12 lg:py-24">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-gold-300">
              Halifax · portfolio demo
            </p>
            <h1 className="mt-4 max-w-xl font-serif text-4xl leading-[1.05] tracking-tight text-gold-200 sm:text-6xl">
              Book the showing. We find the agent.
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-cream/85">
              Pick a home and a time. Gondova offers the visit to a licensed agent who covers that neighbourhood,
              is free for the hour, and ranks highest. When they accept, the same file carries the buyer from offer to keys.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link className={btnGold} href="/listings">
                Search the map
              </Link>
              <Link className={btnLight} href="/cashback">
                Estimate cashback
              </Link>
            </div>
            <p className="mt-6 max-w-xl text-sm leading-relaxed text-gold-200/80">
              Built for Milan Gonda, a real estate agent with Keller Williams Select Realty in Halifax, Nova Scotia. Listings in
              this app are fictional.
            </p>
          </div>
          <div className="rounded-3xl border border-gold-500/30 bg-forest-900 p-5">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-gold-300">A Tuesday at 11:00</p>
            <p className="mt-3 font-serif text-2xl text-cream">88 Fictional Harbourview</p>
            <p className="text-sm text-gold-200">South End · sample only</p>
            <ol className="mt-5 space-y-3 text-sm">
              <li className="rounded-2xl bg-forest-950 px-4 py-3">
                <span className="text-gold-300">1 · Offered</span>
                <p className="mt-1 font-semibold text-cream">Milan Gonda · 4.9</p>
                <p className="text-gold-200/80">Covers South End, free at 11:00, highest rating.</p>
              </li>
              <li className="rounded-2xl border border-gold-500/20 px-4 py-3 text-gold-200">
                <span>2 · Next in line</span>
                <p className="mt-1 font-semibold text-cream">Camille Boudreau · 4.7</p>
                <p>Gets the visit if Milan declines.</p>
              </li>
            </ol>
          </div>
        </Container>
      </section>

      <section className="border-b border-forest-900/10">
        <Container className="grid gap-6 py-12 md:grid-cols-3">
          {[
            ["1", "Request", "The buyer picks a sample home, or pastes an address, and a one-hour slot."],
            ["2", "Match", "Area, then an open hour, then rating. The offer moves down the line if someone declines."],
            ["3", "Close", "A checklist, advice notes, and tracked bookings for inspection, radon, lawyer, mortgage, and insurance."],
          ].map(([step, title, body]) => (
            <article key={step}>
              <p className="font-serif text-4xl text-gold-700">{step}</p>
              <h2 className="mt-2 font-serif text-2xl text-forest-950">{title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted">{body}</p>
            </article>
          ))}
        </Container>
      </section>

      <section>
        <Container className="py-14">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold-700">Sample board</p>
              <h2 className="mt-2 font-serif text-3xl text-forest-950 sm:text-4xl">Homes that are not for sale</h2>
            </div>
            <Link className="text-sm font-semibold text-forest-800 underline-offset-4 hover:underline" href="/listings">
              Open search
            </Link>
          </div>
          {databaseReady ? (
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {featured.map((listing, index) => (
                <ListingCard key={listing.id} listing={listing} headingLevel={3} priority={index < 3} />
              ))}
            </div>
          ) : (
            <div className="mt-6">
              <p className="max-w-xl text-sm leading-relaxed text-muted">
                Sample homes are temporarily unavailable. Refresh in a moment, or email hello@gondova.ca if this continues.
              </p>
              <Link className="mt-4 inline-flex min-h-11 items-center text-sm font-semibold text-forest-800 underline-offset-4 hover:underline" href="/listings">
                Open search
              </Link>
            </div>
          )}
        </Container>
      </section>

      <section className="bg-forest-900 text-cream">
        <Container className="grid items-center gap-8 py-14 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold-300">Buyer cashback</p>
            <h2 className="mt-2 font-serif text-3xl text-gold-200 sm:text-4xl">25% of the buy-side commission, as an estimate.</h2>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-cream/80">
              On a {formatCad(example.price)} home at the default {example.buySideRatePercent}% rate, the buy-side
              commission is {formatCad(example.commission)} and the estimated buyer share is {formatCad(example.cashback)}.
              The rate is editable. {CASHBACK_VERIFY_NOTE} Buyer cashback is subject to Nova Scotia brokerage and NSREC
              rules, lender approval, and a written buyer representation agreement.
            </p>
            <Link className={`${btnGold} mt-6`} href="/cashback">
              Open the calculator
            </Link>
          </div>
          <div className="rounded-3xl border border-gold-500/30 p-6">
            <p className="font-mono text-sm text-gold-200">
              price × {example.buySideRatePercent}% × {CASHBACK_SHARE_PERCENT}%
            </p>
            <p className="mt-4 font-serif text-4xl text-gold-200 sm:text-5xl">{formatCad(example.cashback)}</p>
            <p className="mt-3 text-sm text-cream/75">
              {CASHBACK_VERIFY_NOTE} This is not financial, tax, or legal advice. Rebates must be disclosed and approved by
              the brokerage and must comply with NSREC rules.
            </p>
          </div>
        </Container>
      </section>
    </>
  );
}
