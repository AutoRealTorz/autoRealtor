import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  carouselIndexFromScroll,
  countActiveFilters,
  isDesktopLayout,
  nearbySlideIndexes,
  pinPreviewBounds,
} from "./mobile-ux";

const emptyFilters = {
  q: "",
  city: "",
  neighbourhood: "",
  minPrice: "",
  maxPrice: "",
  minBeds: "",
  minBaths: "",
  propertyType: "",
  status: "ACTIVE",
  minSqft: "",
  maxDaysOnMarket: "",
  favoritesOnly: false,
};

describe("mobile UX helpers", () => {
  it("counts only non-default search filters", () => {
    expect(countActiveFilters(emptyFilters)).toBe(0);
    expect(
      countActiveFilters({
        ...emptyFilters,
        q: "Harbourview",
        minBeds: "3",
        status: "PENDING",
        favoritesOnly: true,
      }),
    ).toBe(4);
  });

  it("maps carousel scroll position to a clamped slide index", () => {
    expect(carouselIndexFromScroll(0, 390, 5)).toBe(0);
    expect(carouselIndexFromScroll(390, 390, 5)).toBe(1);
    expect(carouselIndexFromScroll(2000, 390, 5)).toBe(4);
    expect(carouselIndexFromScroll(10, 0, 5)).toBe(0);
  });

  it("keeps lazy carousel slides near the active photo", () => {
    expect(nearbySlideIndexes(0, 5)).toEqual([0, 1]);
    expect(nearbySlideIndexes(2, 5)).toEqual([1, 2, 3]);
    expect(nearbySlideIndexes(4, 5)).toEqual([3, 4]);
  });

  it("treats 1024px as the desktop split-map breakpoint", () => {
    expect(isDesktopLayout(390)).toBe(false);
    expect(isDesktopLayout(1024)).toBe(true);
  });

  it("builds a tight viewport around a tapped pin for preview lookup", () => {
    const bounds = pinPreviewBounds(44.64, -63.57);
    expect(bounds.south).toBeLessThan(44.64);
    expect(bounds.north).toBeGreaterThan(44.64);
    expect(bounds.west).toBeLessThan(-63.57);
    expect(bounds.east).toBeGreaterThan(-63.57);
  });

  it("ships a web app manifest with standalone display and theme color", () => {
    const manifest = JSON.parse(readFileSync(resolve("src/app/manifest.webmanifest"), "utf8")) as {
      name: string;
      display: string;
      theme_color: string;
      start_url: string;
    };
    expect(manifest.name).toBe("autoRealtor");
    expect(manifest.display).toBe("standalone");
    expect(manifest.theme_color).toBe("#071510");
    expect(manifest.start_url).toBe("/");
  });
});
