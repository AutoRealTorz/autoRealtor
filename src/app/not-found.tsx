import type { Metadata } from "next";
import Link from "next/link";
import { btnGold, btnLight } from "@/components/ui";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <div className="bg-forest-950 text-cream">
      <div className="mx-auto max-w-xl px-5 py-24 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold-300">404</p>
        <h1 className="mt-3 font-serif text-4xl text-gold-200">That page is not here.</h1>
        <p className="mt-4 text-cream/90">The link may be outdated. Browse the sample homes or return to the Gondova start page.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link className={btnGold} href="/listings">
            Browse listings
          </Link>
          <Link className={btnLight} href="/">
            Back to the start
          </Link>
        </div>
      </div>
    </div>
  );
}
