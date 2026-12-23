import { describe, expect, it } from "vitest";
import { renderSavedSearchAlert, renderShowingRequested } from "./templates";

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
    expect(rendered.smsBody).toMatch(/Waterfront Drive/);
    expect(rendered.smsBody).toMatch(/902-980-0070/);
    expect(rendered.emailBody).toMatch(/Keller Williams Select Realty/);
  });

  it("puts sender identification and an unsubscribe link on commercial alerts", () => {
    const rendered = renderSavedSearchAlert({
      buyerFirstName: "Avery",
      listingAddress: "88 Fictional Harbourview, South End",
      preferredTimes: "",
      brokerage: "Keller Williams Select Realty",
      unsubscribeToken: "abc123",
      searchName: "South End",
      alertSummary: "A home matches your saved search.",
    });
    expect(rendered.commercial).toBe(true);
    expect(rendered.emailBody).toMatch(/Unsubscribe: \/unsubscribe\/abc123/);
    expect(rendered.emailBody).toMatch(/Waterfront Drive/);
    expect(rendered.emailBody).toMatch(/902-980-0070/);
    expect(rendered.smsBody).toMatch(/\/unsubscribe\/abc123/);
    expect(rendered.smsBody).toMatch(/Waterfront Drive/);
    expect(rendered.smsBody).toMatch(/902-980-0070/);
  });
});
