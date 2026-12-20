import type { ReactNode } from "react";

export const inputClass =
  "min-h-11 w-full rounded-xl border border-forest-900/15 bg-white px-3 py-2.5 text-base text-ink shadow-[inset_0_1px_0_rgba(255,255,255,0.7)] outline-none ring-gold-500/40 placeholder:text-muted/70 focus:border-forest-600 focus:ring-2 sm:text-sm";

export const btnPrimary =
  "inline-flex min-h-11 items-center justify-center rounded-full bg-forest-700 px-5 py-2.5 text-sm font-semibold text-cream transition hover:bg-forest-800 disabled:cursor-not-allowed disabled:opacity-50";

export const btnGold =
  "inline-flex min-h-11 items-center justify-center rounded-full bg-gold-400 px-5 py-2.5 text-sm font-semibold text-forest-950 transition hover:bg-gold-300 disabled:cursor-not-allowed disabled:opacity-50";

export const btnGhost =
  "inline-flex min-h-11 items-center justify-center rounded-full border border-forest-900/15 bg-white px-4 py-2 text-sm font-semibold text-forest-800 transition hover:border-forest-700 disabled:cursor-not-allowed disabled:opacity-50";

export const btnLight =
  "inline-flex min-h-11 items-center justify-center rounded-full border border-gold-300/50 px-5 py-2.5 text-sm font-semibold text-gold-200 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50";

export const btnDanger =
  "inline-flex min-h-11 items-center justify-center rounded-full border border-danger/30 bg-white px-4 py-2 text-sm font-semibold text-danger transition hover:border-danger hover:bg-danger/5 disabled:cursor-not-allowed disabled:opacity-50";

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
      <h1 className="mt-2 font-serif text-[2rem] leading-[1.12] tracking-tight text-forest-950 sm:text-5xl">{title}</h1>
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
    <section
      className={`rounded-3xl border border-forest-900/10 bg-white p-4 shadow-[0_20px_50px_-36px_rgba(21,44,34,0.55)] sm:p-6 ${className}`}
    >
      {children}
    </section>
  );
}

export function EmptyState({
  title,
  body,
  action,
}: {
  title: string;
  body?: string;
  action?: ReactNode;
}) {
  return (
    <div className="rounded-3xl border border-dashed border-forest-900/15 bg-white/80 px-5 py-8 text-center">
      <p className="font-serif text-xl text-forest-950">{title}</p>
      {body ? <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">{body}</p> : null}
      {action ? <div className="mt-4 flex justify-center">{action}</div> : null}
    </div>
  );
}

export function AuthLinks({ children }: { children: ReactNode }) {
  return <div className="mt-5 flex flex-col gap-1 text-sm text-muted sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-3">{children}</div>;
}
