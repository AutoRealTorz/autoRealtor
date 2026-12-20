import Link from "next/link";
import { CASHBACK_DISCLAIMER } from "@/lib/copy";

export function CashbackDisclaimer() {
  return (
    <div className="text-sm leading-relaxed text-muted">
      <p>{CASHBACK_DISCLAIMER}</p>
      <Link className="mt-2 inline-flex min-h-11 items-center font-semibold text-forest-800 underline-offset-4 hover:underline" href="/cashback/terms">
        Full rebate terms
      </Link>
    </div>
  );
}
