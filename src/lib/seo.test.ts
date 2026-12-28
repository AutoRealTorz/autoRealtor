import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { isDemoListingDataEnabled, isLiveListingFeedActive } from "./demo-mode";
import type { ListingDetail } from "./listings/types";
import {
  PUBLIC_ROBOTS_PATHS,
  PUBLIC_SITEMAP_PATHS,
  faqPageJsonLd,
  listingJsonLd,
  isSampleListingRecord,
  listingPageMetadata,
  organizationJsonLd,
  serializeJsonLd,
} from "./seo";
import { ALL_FAQS, PRIVACY_SECTIONS, TERMS_SECTIONS } from "./trust-content";

const sampleListing: ListingDetail = {
  id: "listing-1",
  slug: "south-end-harbourview",
  address: "88 Fictional Harbourview",
  neighbourhood: "South End",
  city: "Halifax",
  province: "NS",
  postalCode: "X0X 1A2",
  municipality: "Halifax",
  price: 1_245_000,
  beds: 4,
  baths: 3,
  sqft: 2800,
  lotSqft: 5400,
  propertyType: "Detached",
  yearBuilt: 1924,
  fakeMlsNumber: "SAMPLE-1",
  featured: true,
  status: "ACTIVE",
  lat: 44.6352,
  lng: -63.5784,
  taxesAnnual: 10840,
  assessmentValue: 980000,
  daysOnMarket: 6,
  listedAt: "2026-12-01T00:00:00.000Z",
  sellerBrokerage: "Sample Brokerage",
  condoFees: null,
  photos: [],
  description: "Fictional sample listing.",
  heating: "Oil",
  water: "Municipal",
  sewer: "Municipal",
  parking: "Garage",
  basement: "Full",
  pidSample: "00000000",
  features: [],
  assessmentHistory: [],
  taxHistory: [],
  priceHistory: [],
  source: "sample-idx",
};

const envKeys = ["NEXT_PUBLIC_DEMO_LISTINGS", "NEXT_PUBLIC_LIVE_LISTING_FEED", "LIVE_LISTING_FEED"] as const;
const previousEnv = Object.fromEntries(envKeys.map((key) => [key, process.env[key]]));

afterEach(() => {
  for (const key of envKeys) {
    const value = previousEnv[key];
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});

describe("demo listing transparency", () => {
  it("defaults on when live listing sync is not active", () => {
    delete process.env.NEXT_PUBLIC_DEMO_LISTINGS;
    delete process.env.NEXT_PUBLIC_LIVE_LISTING_FEED;
    delete process.env.LIVE_LISTING_FEED;
    expect(isLiveListingFeedActive()).toBe(false);
    expect(isDemoListingDataEnabled()).toBe(true);
  });

  it("turns off when a live listing feed is active", () => {
    delete process.env.NEXT_PUBLIC_DEMO_LISTINGS;
    process.env.NEXT_PUBLIC_LIVE_LISTING_FEED = "true";
    expect(isDemoListingDataEnabled()).toBe(false);
  });

  it("honours an explicit demo listings flag", () => {
    process.env.NEXT_PUBLIC_LIVE_LISTING_FEED = "true";
    process.env.NEXT_PUBLIC_DEMO_LISTINGS = "true";
    expect(isDemoListingDataEnabled()).toBe(true);
    process.env.NEXT_PUBLIC_DEMO_LISTINGS = "false";
    expect(isDemoListingDataEnabled()).toBe(false);
  });
});

describe("seo helpers", () => {
  it("builds listing metadata with canonical and social tags", () => {
    const metadata = listingPageMetadata(sampleListing);
    expect(metadata.title).toBe("88 Fictional Harbourview");
    expect(metadata.description).toMatch(/South End/);
    expect(metadata.alternates?.canonical).toBe("https://gondova.ca/listings/south-end-harbourview");
    expect(metadata.openGraph?.url).toBe("https://gondova.ca/listings/south-end-harbourview");
    expect(metadata.twitter && "card" in metadata.twitter ? metadata.twitter.card : undefined).toBe("summary_large_image");
    expect(metadata.robots).toEqual({ index: false, follow: false });
    expect(isSampleListingRecord(sampleListing)).toBe(true);
  });

  it("keeps live listing detail pages indexable", () => {
    const metadata = listingPageMetadata({
      ...sampleListing,
      source: "crea-ddf",
      fakeMlsNumber: "DDF-1001",
    });
    expect(metadata.robots).toBeUndefined();
  });

  it("emits RealEstateListing and SingleFamilyResidence JSON-LD", () => {
    const jsonLd = listingJsonLd(sampleListing, true);
    const types = jsonLd["@graph"].map((node) => node["@type"]);
    expect(types).toContain("RealEstateListing");
    expect(types).toContain("SingleFamilyResidence");
    expect(jsonLd["@graph"][0]).toMatchObject({
      offers: { availability: "https://schema.org/Discontinued" },
    });
    expect(serializeJsonLd({ html: "<script>" })).toContain("\\u003cscript>");
  });

  it("emits Organization and FAQPage JSON-LD", () => {
    expect(organizationJsonLd()["@type"]).toBe("Organization");
    const faq = faqPageJsonLd(ALL_FAQS);
    expect(faq["@type"]).toBe("FAQPage");
    expect(faq.mainEntity.length).toBe(ALL_FAQS.length);
  });

  it("keeps public trust copy free of the CREA trademark", () => {
    const blob = [
      ...ALL_FAQS.flatMap((item) => [item.question, item.answer]),
      ...PRIVACY_SECTIONS.map((section) => section.body),
      ...TERMS_SECTIONS.map((section) => section.body),
      readFileSync(resolve("src/components/DemoModeBanner.tsx"), "utf8"),
      readFileSync(resolve("src/app/how-it-works/page.tsx"), "utf8"),
    ].join("\n");
    expect(blob).not.toMatch(/REALTOR/i);
    expect(blob).toMatch(/licensed agent/i);
    expect(blob).toMatch(/lender approval/i);
    expect(blob).toMatch(/written buyer representation agreement/i);
  });

  it("lists the new public routes in sitemap and robots helpers", () => {
    for (const path of ["/how-it-works", "/faq", "/privacy", "/terms", "/cashback", "/buyers", "/buyers/halifax"]) {
      expect(PUBLIC_SITEMAP_PATHS).toContain(path);
    }
    for (const path of ["/how-it-works", "/faq", "/privacy", "/terms", "/cashback"]) {
      expect(PUBLIC_ROBOTS_PATHS).toContain(path);
    }
    expect(readFileSync(resolve("src/app/sitemap.ts"), "utf8")).toContain("PUBLIC_SITEMAP_PATHS");
    expect(readFileSync(resolve("src/components/site-footer.tsx"), "utf8")).toContain("/privacy");
  });
});
