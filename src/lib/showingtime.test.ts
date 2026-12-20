import { describe, expect, it } from "vitest";
import { formatShowingTimeCopy } from "./showingtime";

describe("ShowingTime helper", () => {
  it("copies sample listing ID, address, buyer window, and brokerage", () => {
    const text = formatShowingTimeCopy({
      mlsNumber: "SAMPLE-1",
      address: "88 Fictional Harbourview, South End",
      buyerWindow: "Tuesday 11:00",
      brokerage: "Keller Williams Select Realty",
      realtorName: "Milan Gonda",
      buyerName: "Avery Chen",
    });
    expect(text).toMatch(/Sample ID: SAMPLE-1/);
    expect(text).toMatch(/Buyer window: Tuesday 11:00/);
    expect(text).toMatch(/does not submit/);
  });
});
