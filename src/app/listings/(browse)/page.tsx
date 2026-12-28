import type { Metadata } from "next";
import { SearchExperience } from "@/components/search-experience";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Search homes",
  description:
    "Search Nova Scotia homes on Gondova and request a showing with Milan Gonda of Keller Williams Select Realty.",
  path: "/listings",
});
export const revalidate = 60;

export default function ListingsPage() {
  return <SearchExperience />;
}
