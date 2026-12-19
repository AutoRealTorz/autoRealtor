import { ListingGridSkeleton, MapSkeleton } from "@/components/skeletons";

export default function Loading() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-5">
      <div className="h-8 w-48 animate-pulse rounded-full bg-forest-900/10" />
      <div className="mt-6 h-64 overflow-hidden rounded-3xl">
        <MapSkeleton />
      </div>
      <div className="mt-6">
        <ListingGridSkeleton />
      </div>
    </div>
  );
}
