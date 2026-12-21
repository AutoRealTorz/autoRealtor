"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";

const DISMISS_KEY = "gondova-demo-listings-banner";
const listeners = new Set<() => void>();
let memoryDismissed = false;

function emit() {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function isDismissed() {
  if (memoryDismissed) return true;
  try {
    return sessionStorage.getItem(DISMISS_KEY) === "1";
  } catch {
    return false;
  }
}

function getServerDismissed() {
  return false;
}

export function DemoModeBanner({ enabled }: { enabled: boolean }) {
  const dismissed = useSyncExternalStore(subscribe, isDismissed, getServerDismissed);

  if (!enabled || dismissed) return null;

  return (
    <div
      data-demo-listings-banner=""
      className="border-b border-forest-900/10 bg-[#152C22] px-4 py-2.5 text-[#EFC794] print:hidden sm:px-5"
      role="status"
      data-print-hide
      data-sample-banner
    >
      <div className="mx-auto flex max-w-6xl items-start justify-between gap-3">
        <p className="text-xs leading-relaxed sm:text-sm">
          Sample Nova Scotia listings are displayed while a future CREA DDF listing feed is prepared. These homes are for
          demonstration, are not live inventory, and are not for sale.{" "}
          <Link className="font-semibold underline-offset-4 hover:underline" href="/faq">
            Why sample data?
          </Link>
        </p>
        <button
          type="button"
          className="inline-flex min-h-11 shrink-0 items-center rounded-full border border-[#EFC794]/40 px-3 text-xs font-semibold text-[#EFC794] hover:bg-white/10"
          onClick={() => {
            memoryDismissed = true;
            try {
              sessionStorage.setItem(DISMISS_KEY, "1");
            } catch {
              // Private-mode storage failures still hide the banner for this visit.
            }
            emit();
          }}
        >
          Dismiss
        </button>
      </div>
    </div>
  );
}
