import { describe, expect, it } from "vitest";
import { BRAND_CONTRAST_PAIRS, contrastRatio } from "./a11y";

describe("brand contrast", () => {
  it("keeps Gondova text and focus colours at WCAG 2.1 AA", () => {
    for (const pair of BRAND_CONTRAST_PAIRS) {
      expect(contrastRatio(pair.foreground, pair.background), pair.name).toBeGreaterThanOrEqual(pair.minimum);
    }
  });
});
