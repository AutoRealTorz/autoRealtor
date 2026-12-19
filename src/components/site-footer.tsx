import Link from "next/link";
import { Container } from "@/components/ui";
import { BROKERAGE_ATTRIBUTION, IDX_DISCLAIMER, PORTFOLIO_NOTE } from "@/lib/copy";

export function SiteFooter() {
  return (
    <footer className="mt-16 hidden border-t border-forest-900/10 bg-forest-950 text-cream lg:block">
      <Container className="grid gap-8 py-10 md:grid-cols-[1.4fr_0.8fr]">
        <div>
          <p className="font-serif text-2xl">autoRealtor</p>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-gold-200">{PORTFOLIO_NOTE}</p>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-gold-200">{BROKERAGE_ATTRIBUTION}</p>
          <p className="mt-3 max-w-xl text-xs leading-relaxed text-gold-200/80">{IDX_DISCLAIMER}</p>
        </div>
        <div className="text-sm text-gold-200">
          <p className="font-semibold text-cream">In this demo</p>
          <ul className="mt-3 space-y-2">
            <li>
              <Link className="hover:text-cream" href="/listings">
                Map and list search
              </Link>
            </li>
            <li>
              <Link className="hover:text-cream" href="/cashback">
                Cashback estimate
              </Link>
            </li>
            <li>
              <Link className="hover:text-cream" href="/cashback/terms">
                Rebate terms
              </Link>
            </li>
            <li>
              <Link className="hover:text-cream" href="/login">
                Buyer, realtor, and admin sign-in
              </Link>
            </li>
          </ul>
        </div>
      </Container>
    </footer>
  );
}
