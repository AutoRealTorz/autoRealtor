import { describe, expect, it } from "vitest";
import { renderShowingRequested } from "./templates";

describe("showing templates", () => {
  it("includes the listing and brokerage in the confirmation", () => {
    const rendered = renderShowingRequested({
      buyerFirstName: "Avery",
      listingAddress: "88 Fictional Harbourview, South End",
      preferredTimes: "2026-12-22 11:00",
      brokerage: "Keller Williams Select Realty",
    });
    expect(rendered.subject).toMatch(/Harbourview/);
    expect(rendered.emailBody).toMatch(/Keller Williams Select Realty/);
    expect(rendered.smsBody).toMatch(/showing request/);
  });
});
