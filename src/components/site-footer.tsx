import Link from "next/link";
import { FooterBrandLockup } from "@/components/brand-lockup";
import { Container } from "@/components/ui";
import {
  KW_OWNERSHIP_STATEMENT,
  PORTFOLIO_NOTE,
  SAMPLE_DATA_NOTE,
  TERRITORY_DISCLOSURE,
} from "@/lib/copy";
import { publishedNsrecLicenceNumber } from "@/lib/licence";
import { BUYER_LANDING_NAV } from "@/lib/buyer-landings";

export function SiteFooter() {
  return (
    <footer className="border-t border-forest-900/10 bg-forest-950 pb-[calc(var(--bottom-nav)+env(safe-area-inset-bottom))] text-cream print:hidden lg:pb-0" data-print-hide>
      <Container className="grid gap-8 py-10 md:grid-cols-[1.4fr_0.8fr] md:gap-12">
        <div>
          <FooterBrandLockup />
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-gold-200">{PORTFOLIO_NOTE}</p>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-gold-200">{TERRITORY_DISCLOSURE}</p>
          {publishedNsrecLicenceNumber() ? (
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-gold-200">
              NSREC licence {publishedNsrecLicenceNumber()}
            </p>
          ) : null}
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-gold-200">
            {SAMPLE_DATA_NOTE}{" "}
            <Link className="font-semibold underline-offset-4 hover:underline" href="/faq">
              Why sample data?
            </Link>
          </p>
          <p className="mt-3 max-w-xl text-xs leading-relaxed text-gold-200">{KW_OWNERSHIP_STATEMENT}</p>
        </div>
        <nav className="text-sm text-gold-200" aria-label="Footer">
          <p className="font-semibold text-cream">Explore Gondova</p>
          <ul className="mt-3 grid gap-1 sm:grid-cols-2 md:grid-cols-1">
            <li>
              <Link className="inline-flex min-h-11 items-center hover:text-cream" href="/listings">
                Map and list search
              </Link>
            </li>
            <li>
              <Link className="inline-flex min-h-11 items-center hover:text-cream" href="/buyers">
                Nova Scotia buyer guides
              </Link>
            </li>
            {BUYER_LANDING_NAV.map((item) => (
              <li key={item.href}>
                <Link className="inline-flex min-h-11 items-center hover:text-cream" href={item.href}>
                  {item.label}
                </Link>
              </li>
            ))}
            <li>
              <Link className="inline-flex min-h-11 items-center hover:text-cream" href="/cashback">
                Cashback estimate
              </Link>
            </li>
            <li>
              <Link className="inline-flex min-h-11 items-center hover:text-cream" href="/cashback/terms">
                Rebate terms
              </Link>
            </li>
            <li>
              <Link className="inline-flex min-h-11 items-center hover:text-cream" href="/how-it-works">
                How it works
              </Link>
            </li>
            <li>
              <Link className="inline-flex min-h-11 items-center hover:text-cream" href="/faq">
                FAQ
              </Link>
            </li>
            <li>
              <Link className="inline-flex min-h-11 items-center hover:text-cream" href="/privacy">
                Privacy
              </Link>
            </li>
            <li>
              <Link className="inline-flex min-h-11 items-center hover:text-cream" href="/terms">
                Terms
              </Link>
            </li>
            <li>
              <Link className="inline-flex min-h-11 items-center hover:text-cream" href="/login">
                Buyer, agent, and admin sign-in
              </Link>
            </li>
          </ul>
        </nav>
      </Container>
    </footer>
  );
}
