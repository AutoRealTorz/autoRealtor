import type { ReactNode } from "react";

export const inputClass =
  "min-h-11 w-full rounded-xl border border-forest-900/15 bg-white px-3 py-2.5 text-base text-ink outline-none ring-gold-500/40 placeholder:text-muted/70 focus:border-forest-600 focus:ring-2 sm:text-sm";

export const btnPrimary =
  "inline-flex min-h-11 items-center justify-center rounded-full bg-forest-700 px-5 py-2.5 text-sm font-semibold text-cream transition hover:bg-forest-800";

export const btnGold =
  "inline-flex min-h-11 items-center justify-center rounded-full bg-gold-400 px-5 py-2.5 text-sm font-semibold text-forest-950 transition hover:bg-gold-300";

export const btnGhost =
  "inline-flex min-h-11 items-center justify-center rounded-full border border-forest-900/15 bg-white px-4 py-2 text-sm font-semibold text-forest-800 transition hover:border-forest-700";

export const btnLight =
  "inline-flex min-h-11 items-center justify-center rounded-full border border-gold-300/50 px-5 py-2.5 text-sm font-semibold text-gold-200 transition hover:bg-white/10";

export const btnDanger =
  "inline-flex min-h-11 items-center justify-center rounded-full border border-forest-900/15 px-4 py-2 text-sm font-semibold text-forest-800 transition hover:border-gold-700 hover:text-gold-700";

export function Container({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`mx-auto w-full max-w-6xl px-4 sm:px-5 ${className}`}>{children}</div>;
}

export function PageIntro({
  eyebrow,
  title,
  lede,
  className = "",
}: {
  eyebrow?: string;
  title: string;
  lede?: string;
  className?: string;
}) {
  return (
    <header className={`max-w-3xl ${className}`}>
      {eyebrow ? (
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold-700">{eyebrow}</p>
      ) : null}
      <h1 className="mt-2 font-serif text-4xl tracking-tight text-forest-950 sm:text-5xl">{title}</h1>
      {lede ? <p className="mt-4 text-base leading-relaxed text-muted sm:text-lg">{lede}</p> : null}
    </header>
  );
}

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-forest-900">{label}</span>
      {children}
      {hint ? <span className="mt-1.5 block text-xs leading-relaxed text-muted">{hint}</span> : null}
    </label>
  );
}

export function Panel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-3xl border border-forest-900/10 bg-white p-4 shadow-[0_20px_50px_-36px_rgba(7,21,16,0.7)] sm:p-6 ${className}`}>
      {children}
    </section>
  );
}
