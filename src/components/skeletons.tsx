export function MapSkeleton({ label = "Loading map" }: { label?: string }) {
  return (
    <div className="flex h-full min-h-64 animate-pulse flex-col justify-end bg-forest-900 p-4" role="status" aria-label={label}>
      <div className="h-8 w-28 rounded-full bg-forest-700" />
      <div className="mt-3 h-8 w-40 rounded-full bg-forest-800" />
      <span className="sr-only">{label}</span>
    </div>
  );
}

export function ListingCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-3xl border border-forest-900/10 bg-white">
      <div className="aspect-[16/10] animate-pulse bg-forest-800" />
      <div className="space-y-3 p-5">
        <div className="h-3 w-32 animate-pulse rounded-full bg-forest-900/10" />
        <div className="h-7 w-48 animate-pulse rounded-full bg-forest-900/10" />
        <div className="h-8 w-28 animate-pulse rounded-full bg-forest-900/10" />
        <div className="h-4 w-40 animate-pulse rounded-full bg-forest-900/10" />
      </div>
    </div>
  );
}

export function ListingGridSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="grid gap-4 md:grid-cols-2" role="status" aria-label="Loading listings">
      {Array.from({ length: count }).map((_, index) => (
        <ListingCardSkeleton key={index} />
      ))}
    </div>
  );
}
