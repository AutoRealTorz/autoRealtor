export default function Loading() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-5" role="status" aria-label="Loading">
      <div className="h-3 w-24 animate-pulse rounded-full bg-forest-900/10" />
      <div className="mt-4 h-10 w-64 max-w-full animate-pulse rounded-full bg-forest-900/10" />
      <div className="mt-6 h-40 animate-pulse rounded-3xl bg-white" />
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <div className="h-32 animate-pulse rounded-3xl bg-white" />
        <div className="h-32 animate-pulse rounded-3xl bg-white" />
      </div>
      <span className="sr-only">Loading</span>
    </div>
  );
}
