import type { Metadata } from "next";
import { brandOgImage } from "@/lib/brand";
import { isDemoListingDataEnabled } from "@/lib/demo-mode";
import { formatCad, formatCount } from "@/lib/format";
import type { ListingDetail } from "@/lib/listings/types";
import type { FaqItem } from "@/lib/trust-content";

export const SITE_URL = "https://gondova.ca";
export const SITE_NAME = "Gondova";
export const SITE_EMAIL = "hello@gondova.ca";

export const PUBLIC_SITEMAP_PATHS = [
  "/",
  "/listings",
  "/listings/paste",
  "/cashback",
  "/cashback/terms",
  "/how-it-works",
  "/faq",
  "/privacy",
  "/terms",
  "/login",
  "/register",
  "/buyers",
  "/buyers/halifax",
  "/buyers/bedford",
  "/buyers/dartmouth",
  "/buyers/sackville",
  "/buyers/waverley-fall-river",
  "/buyers/military-relocation-halifax",
] as const;

export const PUBLIC_ROBOTS_PATHS = [
  "/",
  "/listings",
  "/cashback",
  "/how-it-works",
  "/faq",
  "/privacy",
  "/terms",
  "/buyers",
  "/buyers/halifax",
  "/buyers/bedford",
  "/buyers/dartmouth",
  "/buyers/sackville",
  "/buyers/waverley-fall-river",
  "/buyers/military-relocation-halifax",
] as const;

export function absoluteUrl(path: string): string {
  if (!path || path === "/") return SITE_URL;
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export function pageMetadata({
  title,
  description,
  path,
}: {
  title: string;
  description: string;
  path: string;
}): Metadata {
  const url = absoluteUrl(path);
  const socialTitle = `${title} · ${SITE_NAME}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title: socialTitle,
      description,
      url,
      siteName: SITE_NAME,
      locale: "en_CA",
      type: "website",
      images: [brandOgImage],
    },
    twitter: {
      card: "summary_large_image",
      title: socialTitle,
      description,
      images: [brandOgImage.url],
    },
  };
}

export function listingMetaDescription(listing: ListingDetail, demoListings = isDemoListingDataEnabled()): string {
  const facts = `${formatCount(listing.beds)} bed, ${formatCount(listing.baths)} bath ${listing.propertyType.toLowerCase()} in ${listing.neighbourhood}, ${listing.city}, Nova Scotia. Asking ${formatCad(listing.price)}.`;
  if (demoListings) {
    return `${facts} Sample Gondova listing for demonstration, not a live listing-board record and not for sale.`;
  }
  return `${facts} Book a showing with a licensed Nova Scotia agent on Gondova.`;
}

export function isSampleListingRecord(listing: Pick<ListingDetail, "source" | "fakeMlsNumber">): boolean {
  return listing.source === "sample-idx" || listing.fakeMlsNumber.startsWith("SAMPLE");
}

export function listingPageMetadata(listing: ListingDetail | null): Metadata {
  if (!listing) {
    return pageMetadata({
      title: "Listing",
      description: "A Nova Scotia home on Gondova.",
      path: "/listings",
    });
  }
  const metadata = pageMetadata({
    title: listing.address,
    description: listingMetaDescription(listing),
    path: `/listings/${listing.slug}`,
  });
  if (isSampleListingRecord(listing)) {
    return {
      ...metadata,
      robots: {
        index: false,
        follow: false,
      },
    };
  }
  return metadata;
}

export function organizationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: SITE_NAME,
    url: SITE_URL,
    email: SITE_EMAIL,
    logo: absoluteUrl("/brand/gondova-logo.png"),
    areaServed: {
      "@type": "AdministrativeArea",
      name: "Nova Scotia",
    },
    contactPoint: {
      "@type": "ContactPoint",
      email: SITE_EMAIL,
      contactType: "customer support",
      areaServed: "CA-NS",
      availableLanguage: "English",
    },
  };
}

function residenceType(propertyType: string): "Apartment" | "SingleFamilyResidence" {
  return propertyType.toLowerCase().includes("condo") ? "Apartment" : "SingleFamilyResidence";
}

function offerAvailability(status: string): string {
  if (status === "SOLD") return "https://schema.org/SoldOut";
  if (status === "PENDING" || status === "CONDITIONAL") return "https://schema.org/LimitedAvailability";
  return "https://schema.org/InStock";
}

export function listingJsonLd(listing: ListingDetail, demoListings = isDemoListingDataEnabled()) {
  const url = absoluteUrl(`/listings/${listing.slug}`);
  const residence = residenceType(listing.propertyType);
  const description = listingMetaDescription(listing, demoListings);

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "RealEstateListing",
        "@id": `${url}#listing`,
        name: listing.address,
        url,
        datePosted: listing.listedAt,
        description,
        image: absoluteUrl(brandOgImage.url),
        about: { "@id": `${url}#residence` },
        offers: {
          "@type": "Offer",
          price: listing.price,
          priceCurrency: "CAD",
          availability: demoListings ? "https://schema.org/Discontinued" : offerAvailability(listing.status),
          url,
        },
      },
      {
        "@type": residence,
        "@id": `${url}#residence`,
        name: listing.address,
        description: listing.description,
        url,
        numberOfRooms: listing.beds,
        numberOfBathroomsTotal: listing.baths,
        floorSize: {
          "@type": "QuantitativeValue",
          value: listing.sqft,
          unitCode: "FTK",
        },
        address: {
          "@type": "PostalAddress",
          streetAddress: listing.address,
          addressLocality: listing.city,
          addressRegion: "NS",
          postalCode: listing.postalCode,
          addressCountry: "CA",
        },
        geo: {
          "@type": "GeoCoordinates",
          latitude: listing.lat,
          longitude: listing.lng,
        },
      },
    ],
  };
}

export function faqPageJsonLd(faqs: FaqItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };
}
