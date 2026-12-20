const TONE: Record<string, string> = {
  MATCHED: "bg-gold-200 text-forest-950",
  OFFERED: "bg-gold-200 text-forest-950",
  REQUESTED: "bg-gold-200 text-forest-950",
  IN_PROGRESS: "bg-gold-200 text-forest-950",
  ACCEPTED: "bg-forest-700 text-cream",
  CLAIMED: "bg-forest-700 text-cream",
  BOOKED_IN_SHOWINGTIME: "bg-forest-700 text-cream",
  CONFIRMED: "bg-forest-700 text-cream",
  DONE: "bg-forest-700 text-cream",
  COMPLETED: "bg-forest-700 text-cream",
  SCHEDULED: "bg-forest-100 text-forest-900",
  QUEUED: "bg-white text-forest-900 ring-1 ring-gold-500/80",
  SKIPPED: "bg-white text-forest-800 ring-1 ring-forest-900/15",
  DECLINED: "bg-white text-danger ring-1 ring-danger/25",
  CANCELLED: "bg-white text-danger ring-1 ring-danger/25",
  TIMED_OUT: "bg-gold-200 text-forest-950",
  UNMATCHED: "bg-gold-200 text-forest-950",
  FALLBACK: "bg-gold-200 text-forest-950",
};

export function StatusPill({ status, label }: { status: string; label?: string }) {
  const tone = TONE[status] ?? "bg-white text-forest-800 ring-1 ring-forest-900/15";
  return (
    <span className={`inline-flex max-w-full items-center whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${tone}`}>
      {label ?? status}
    </span>
  );
}
