import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-5 py-24 text-center">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold-700">404</p>
      <h1 className="mt-3 font-serif text-4xl text-forest-950">That page is not here.</h1>
      <p className="mt-4 text-muted">The link may be outdated. Search the sample homes or return to the Gondova start page.</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link className="inline-flex min-h-11 items-center rounded-full bg-forest-700 px-5 py-2.5 text-sm font-semibold text-cream" href="/">
          Back to the start
        </Link>
        <Link className="inline-flex min-h-11 items-center rounded-full border border-forest-900/15 bg-white px-5 py-2.5 text-sm font-semibold text-forest-800" href="/listings">
          Search homes
        </Link>
      </div>
    </div>
  );
}
