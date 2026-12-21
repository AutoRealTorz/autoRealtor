export function Flash({ message, tone = "warn", id }: { message?: string; tone?: "warn" | "ok"; id?: string }) {
  if (!message) return null;
  const toneClass =
    tone === "ok"
      ? "border-forest-600/30 bg-forest-100 text-forest-950"
      : "border-gold-700/30 bg-gold-200/80 text-forest-950";
  return (
    <p id={id} className={`rounded-2xl border px-4 py-3 text-sm leading-relaxed ${toneClass}`} role="status" aria-live="polite">
      {message}
    </p>
  );
}
