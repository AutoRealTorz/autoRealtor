"use client";

import { HeaderBrandLockup } from "@/components/brand-lockup";
import { MobileNav } from "@/components/mobile-nav";
import { SessionNav } from "@/components/session-nav";
import { DEMO_BANNER } from "@/lib/copy";

export function SiteHeader() {
  return (
    <header
      className="relative z-50 print:hidden lg:sticky lg:top-0"
      style={{ paddingTop: "env(safe-area-inset-top)" }}
      data-print-hide
      data-site-header
    >
      <div className="bg-gold-400 px-4 py-2 text-center text-[11px] font-semibold tracking-wide text-forest-950 sm:px-5 sm:text-xs">
        {DEMO_BANNER}
      </div>
      <div className="border-b border-gold-500/25 bg-forest-950">
        <div className="mx-auto max-w-6xl px-4 py-2.5 lg:px-5 lg:py-3">
          <div className="site-header-inner">
            <HeaderBrandLockup />
            <div className="site-header-nav hidden min-w-0 lg:flex lg:items-center">
              <SessionNav />
            </div>
            <div className="site-header-menu lg:hidden">
              <MobileNav variant="header" />
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
