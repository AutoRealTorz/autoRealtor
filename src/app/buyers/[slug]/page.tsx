import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BuyerLandingView } from "@/components/buyer-landing";
import { BUYER_LANDINGS, buyerLandingBySlug } from "@/lib/buyer-landings";
import { pageMetadata } from "@/lib/seo";

export function generateStaticParams() {
  return BUYER_LANDINGS.map((landing) => ({ slug: landing.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const landing = buyerLandingBySlug(slug);
  if (!landing) {
    return pageMetadata({
      title: "Buyer guide",
      description: "Nova Scotia buyer guide on Gondova.",
      path: "/buyers",
    });
  }
  return pageMetadata({
    title: landing.title,
    description: landing.description,
    path: landing.path,
  });
}

export default async function BuyerLandingPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const landing = buyerLandingBySlug(slug);
  if (!landing) notFound();
  return <BuyerLandingView landing={landing} />;
}
