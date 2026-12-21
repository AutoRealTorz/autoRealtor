"use client";

import Link from "next/link";
import { btnGold, btnLight } from "@/components/ui";

export default function ErrorPage({
  retry,
  reset,
}: {
  error: Error & { digest?: string };
  retry?: () => void;
  reset?: () => void;
}) {
  return (
    <div className="bg-forest-950 text-cream">
      <div className="mx-auto max-w-xl px-5 py-24 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold-300">Something failed</p>
        <h1 className="mt-3 font-serif text-4xl text-gold-200">This page did not load.</h1>
        <p className="mt-4 text-cream/90">Try it again. If this keeps happening, browse the sample homes or email hello@gondova.ca.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button className={btnGold} type="button" onClick={() => (retry ?? reset)?.()}>
            Try again
          </button>
          <Link className={btnLight} href="/listings">
            Browse listings
          </Link>
        </div>
      </div>
    </div>
  );
}
