"use client";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto max-w-xl px-5 py-24 text-center">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold-700">Something failed</p>
      <h1 className="mt-3 font-serif text-4xl text-forest-950">This page did not load.</h1>
      <p className="mt-4 text-muted">Try it again. If the database is missing, run the setup command from the README.</p>
      <button
        className="mt-6 rounded-full bg-forest-700 px-5 py-2.5 text-sm font-semibold text-cream"
        type="button"
        onClick={() => reset()}
      >
        Try again
      </button>
    </div>
  );
}
