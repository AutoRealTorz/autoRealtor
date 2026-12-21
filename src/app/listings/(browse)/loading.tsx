import { ListingGridSkeleton, MapSkeleton } from "@/components/skeletons";

export default function ListingsLoading() {
  return (
    <div
      className="search-shell flex min-h-0 flex-1 flex-col overflow-hidden"
      role="status"
      aria-label="Loading search"
    >
      <span className="sr-only">Loading search</span>
      <div className="border-b border-forest-900/10 bg-paper px-4 py-3">
        <div className="h-11 animate-pulse rounded-xl bg-forest-900/10" />
      </div>
      <div className="grid min-h-0 flex-1 lg:grid-cols-2">
        <MapSkeleton />
        <div className="hidden overflow-hidden bg-paper p-4 lg:block">
          <ListingGridSkeleton />
        </div>
      </div>
    </div>
  );
}
