export function Flash({ message, tone = "warn" }: { message?: string; tone?: "warn" | "ok" }) {
  if (!message) return null;
  const toneClass =
    tone === "ok"
      ? "border-forest-600/30 bg-forest-100 text-forest-950"
      : "border-gold-700/30 bg-gold-200/80 text-forest-950";
  return <p className={`rounded-2xl border px-4 py-3 text-sm leading-relaxed ${toneClass}`}>{message}</p>;
}
