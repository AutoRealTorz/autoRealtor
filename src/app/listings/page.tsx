import type { Metadata } from "next";
import { SearchExperience } from "@/components/search-experience";
import { favoriteIdsForSession } from "@/app/actions/favorites";
import { getSession } from "@/lib/auth";
import { ROLES } from "@/lib/domain";
import { getListingSource } from "@/lib/listings/sample-source";

export const metadata: Metadata = { title: "Search homes" };

export default async function ListingsPage() {
  const source = getListingSource();
  const result = await source.search({ status: undefined, sort: "newest" });
  const session = await getSession();
  const savedIds = session?.role === ROLES.BUYER ? await favoriteIdsForSession() : [];

  return <SearchExperience listings={result.listings} signedIn={session?.role === ROLES.BUYER} savedIds={savedIds} />;
}
