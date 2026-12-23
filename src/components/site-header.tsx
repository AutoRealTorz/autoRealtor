"use client";

import { Logo } from "@/components/marks";
import { MobileNav } from "@/components/mobile-nav";
import { SessionNav } from "@/components/session-nav";
import { BROKERAGE_NAME, DEMO_BANNER } from "@/lib/copy";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 print:hidden" style={{ paddingTop: "env(safe-area-inset-top)" }} data-print-hide>
      <div className="bg-gold-400 px-4 py-2 text-center text-[11px] font-semibold tracking-wide text-forest-950 sm:px-5 sm:text-xs">
        {DEMO_BANNER}
      </div>
      <div className="border-b border-gold-500/25 bg-forest-950">
        <div className="mx-auto max-w-6xl px-4 py-2.5 lg:px-5 lg:py-3">
          <p className="font-serif text-2xl leading-tight tracking-tight text-gold-200 sm:text-3xl" data-brokerage-name>
            {BROKERAGE_NAME}
          </p>
          <div className="mt-2 flex items-center justify-between gap-3 lg:gap-x-5">
            <Logo />
            <div className="hidden min-w-0 flex-1 lg:flex lg:items-center">
              <SessionNav />
            </div>
            <MobileNav variant="header" />
          </div>
        </div>
      </div>
    </header>
  );
}
