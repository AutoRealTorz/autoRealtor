import type { Metadata } from "next";
import { SearchExperience } from "@/components/search-experience";

export const metadata: Metadata = { title: "Search homes" };
export const revalidate = 60;

export default function ListingsPage() {
  return <SearchExperience />;
}
