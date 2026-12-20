import { describe, expect, it } from "vitest";
import { loadDdfFixture } from "./fixture-provider";
import { mapDdfProperty, mapPropertyType, mapStatus } from "./mapper";

const fixture = loadDdfFixture();
const halifax = fixture.properties.find((row) => row.ListingKey === "NS-FIX-1001");
const condo = fixture.properties.find((row) => row.ListingKey === "NS-FIX-1002");
const withheld = fixture.properties.find((row) => row.ListingKey === "NS-FIX-1007");
const noCoords = fixture.properties.find((row) => row.ListingKey === "NS-FIX-1005");
const hidden = fixture.properties.find((row) => row.ListingKey === "NS-FIX-1006");
const closed = fixture.properties.find((row) => row.ListingKey === "NS-FIX-1004");

describe("DDF mapper", () => {
  it("maps a Nova Scotia RESO property into the Prisma Listing write shape", () => {
    expect(halifax).toBeTruthy();
    const mapped = mapDdfProperty(halifax!, {
      now: new Date("2026-12-20T00:00:00.000Z"),
      officeName: "Keller Williams Select Realty",
    });
    expect(mapped.ok).toBe(true);
    if (!mapped.ok) return;
    expect(mapped.listing.externalKey).toBe("NS-FIX-1001");
    expect(mapped.listing.fakeMlsNumber).toBe("202612001");
    expect(mapped.listing.address).toBe("14 Fixture Birch Lane");
    expect(mapped.listing.city).toBe("Halifax");
    expect(mapped.listing.neighbourhood).toBe("South End");
    expect(mapped.listing.province).toBe("NS");
    expect(mapped.listing.postalCode).toBe("B3H 1A1");
    expect(mapped.listing.price).toBe(689000);
    expect(mapped.listing.beds).toBe(3);
    expect(mapped.listing.baths).toBe(2);
    expect(mapped.listing.sqft).toBe(1680);
    expect(mapped.listing.propertyType).toBe("Detached");
    expect(mapped.listing.status).toBe("ACTIVE");
    expect(mapped.listing.sellerBrokerage).toBe("Keller Williams Select Realty");
    expect(mapped.listing.listingBrokerage).toBe("Keller Williams Select Realty");
    expect(mapped.listing.source).toBe("crea-ddf");
    expect(mapped.listing.listingUrl).toBe("https://www.realtor.ca/real-estate/202612001/14-fixture-birch-lane");
    const photos = JSON.parse(mapped.listing.photosJson) as Array<{ url?: string; tone: string }>;
    expect(photos[0]?.url).toContain("ns-fix-1001-1.jpg");
    expect(photos[0]?.tone).toBeTruthy();
  });

  it("maps condo fees, Nova Scotia spelling, and pending/sold statuses", () => {
    const mappedCondo = mapDdfProperty(condo!, { officeName: "Fixture Harbour Realty" });
    expect(mappedCondo.ok).toBe(true);
    if (mappedCondo.ok) {
      expect(mappedCondo.listing.propertyType).toBe("Condo");
      expect(mappedCondo.listing.condoFees).toBe(365);
      expect(mappedCondo.listing.province).toBe("NS");
    }
    expect(mapStatus("Pending")).toBe("PENDING");
    expect(mapStatus("Closed")).toBe("SOLD");
    expect(mapStatus("Expired")).toBe("INACTIVE");
    expect(mapPropertyType({ PropertySubType: "Row House" })).toBe("Row house");
    const mappedClosed = mapDdfProperty(closed!, { officeName: "Fixture Harbour Realty" });
    expect(mappedClosed.ok && mappedClosed.listing.status).toBe("SOLD");
  });

  it("skips listings that cannot be shown or placed on the map", () => {
    expect(mapDdfProperty(noCoords!).ok).toBe(false);
    expect(mapDdfProperty(hidden!).ok).toBe(false);
  });

  it("withholds the street address when InternetAddressDisplayYN is false", () => {
    const mapped = mapDdfProperty(withheld!, { officeName: "Keller Williams Select Realty" });
    expect(mapped.ok).toBe(true);
    if (mapped.ok) expect(mapped.listing.address).toBe("Address withheld, Bedford");
  });
});
