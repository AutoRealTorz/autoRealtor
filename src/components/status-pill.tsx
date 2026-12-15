const TONE: Record<string, string> = {
  MATCHED: "bg-gold-200 text-forest-950",
  OFFERED: "bg-gold-200 text-forest-950",
  REQUESTED: "bg-gold-200 text-forest-950",
  IN_PROGRESS: "bg-gold-200 text-forest-950",
  ACCEPTED: "bg-forest-700 text-cream",
  DONE: "bg-forest-700 text-cream",
  COMPLETED: "bg-forest-700 text-cream",
  SCHEDULED: "bg-forest-100 text-forest-900",
  QUEUED: "bg-white text-forest-900 ring-1 ring-gold-500/80",
};

export function StatusPill({ status, label }: { status: string; label?: string }) {
  const tone = TONE[status] ?? "bg-white text-forest-800 ring-1 ring-forest-900/15";
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${tone}`}>
      {label ?? status}
    </span>
  );
}
