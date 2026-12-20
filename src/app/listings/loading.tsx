import { ListingGridSkeleton, MapSkeleton } from "@/components/skeletons";

export default function ListingsLoading() {
  return (
    <div className="search-shell flex h-[calc(100dvh-var(--app-header)-var(--demo-notice)-var(--bottom-nav)-env(safe-area-inset-bottom))] flex-col overflow-hidden lg:h-[calc(100dvh-var(--app-header)-var(--demo-notice))]">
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
