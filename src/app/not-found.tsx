import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-5 py-24 text-center">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold-700">404</p>
      <h1 className="mt-3 font-serif text-4xl text-forest-950">That page is not here.</h1>
      <Link className="mt-6 inline-flex rounded-full bg-forest-700 px-5 py-2.5 text-sm font-semibold text-cream" href="/">
        Back to the start
      </Link>
    </div>
  );
}
