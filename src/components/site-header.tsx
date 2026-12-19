"use client";

import { Logo } from "@/components/marks";
import { MobileNav } from "@/components/mobile-nav";
import { SessionNav } from "@/components/session-nav";
import { DEMO_BANNER } from "@/lib/copy";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40" style={{ paddingTop: "env(safe-area-inset-top)" }}>
      <div className="bg-gold-400 px-4 py-2 text-center text-[11px] font-semibold tracking-wide text-forest-950 sm:px-5 sm:text-xs">
        {DEMO_BANNER}
      </div>
      <div className="border-b border-gold-500/30 bg-forest-950">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 lg:flex-wrap lg:gap-x-5 lg:gap-y-3 lg:px-5 lg:py-4">
          <Logo />
          <div className="hidden min-w-0 flex-1 lg:flex lg:flex-wrap lg:items-center">
            <SessionNav />
          </div>
          <MobileNav variant="header" />
        </div>
      </div>
    </header>
  );
}
