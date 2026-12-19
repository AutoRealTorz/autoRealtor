import Link from "next/link";
import { CASHBACK_DISCLAIMER } from "@/lib/copy";

export function CashbackDisclaimer() {
  return (
    <p className="text-sm leading-relaxed text-muted">
      {CASHBACK_DISCLAIMER}{" "}
      <Link className="font-semibold text-forest-800 underline-offset-4 hover:underline" href="/cashback/terms">
        Full rebate terms
      </Link>
    </p>
  );
}
