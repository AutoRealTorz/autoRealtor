import { Container } from "@/components/ui";

export default function ListingLoading() {
  return (
    <Container className="py-6 lg:py-10">
      <div role="status" aria-label="Loading listing">
        <div className="h-4 w-32 animate-pulse rounded-full bg-forest-900/10" />
        <div className="mt-4 h-10 w-72 max-w-full animate-pulse rounded-full bg-forest-900/10" />
        <div className="mt-6 aspect-[16/10] animate-pulse rounded-3xl bg-forest-800" />
        <div className="mt-6 grid gap-3 sm:grid-cols-4">
          <div className="h-16 animate-pulse rounded-2xl bg-white" />
          <div className="h-16 animate-pulse rounded-2xl bg-white" />
          <div className="h-16 animate-pulse rounded-2xl bg-white" />
          <div className="h-16 animate-pulse rounded-2xl bg-white" />
        </div>
        <span className="sr-only">Loading listing</span>
      </div>
    </Container>
  );
}
