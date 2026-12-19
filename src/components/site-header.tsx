import { Logo } from "@/components/marks";
import { SessionNav } from "@/components/session-nav";
import { DEMO_BANNER } from "@/lib/copy";

export function SiteHeader() {
  return (
    <header>
      <div className="bg-gold-400 px-5 py-2 text-center text-xs font-semibold tracking-wide text-forest-950">
        {DEMO_BANNER}
      </div>
      <div className="border-b border-gold-500/30 bg-forest-950">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-5 gap-y-3 px-5 py-4">
          <Logo />
          <SessionNav />
        </div>
      </div>
    </header>
  );
}
