import { describe, expect, it } from "vitest";
import { parseGuestContact } from "./accounts";

describe("parseGuestContact", () => {
  it("accepts a complete guest contact", () => {
    const result = parseGuestContact({
      firstName: "Avery",
      lastName: "Chen",
      email: "Avery@Example.com",
      phone: "902-555-0148",
    });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.contact.email).toBe("avery@example.com");
  });

  it("rejects a short phone number", () => {
    const result = parseGuestContact({
      firstName: "Avery",
      lastName: "Chen",
      email: "avery@example.com",
      phone: "555",
    });
    expect(result.ok).toBe(false);
  });
});
