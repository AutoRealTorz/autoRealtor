import Link from "next/link";
import { btnGhost, btnPrimary } from "@/components/ui";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-5 py-24 text-center">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold-700">404</p>
      <h1 className="mt-3 font-serif text-4xl text-forest-950">That page is not here.</h1>
      <p className="mt-4 text-muted">The link may be outdated. Search the sample homes or return to the Gondova start page.</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link className={btnPrimary} href="/">
          Back to the start
        </Link>
        <Link className={btnGhost} href="/listings">
          Search homes
        </Link>
      </div>
    </div>
  );
}
