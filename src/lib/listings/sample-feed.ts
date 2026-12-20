import type { Neighbourhood } from "@/lib/neighbourhoods";
import { photosFor } from "./photos";
import type { HistoryPoint, ListingDetail, ListingPhoto, PriceEvent } from "./types";

export type SampleListingRecord = ListingDetail & {
  featured: boolean;
};

type Compact = {
  slug: string;
  address: string;
  neighbourhood: Neighbourhood;
  city: string;
  postalCode: string;
  price: number;
  beds: number;
  baths: number;
  sqft: number;
  lotSqft: number | null;
  propertyType: string;
  yearBuilt: number;
  featured: boolean;
  status: string;
  lat: number;
  lng: number;
  daysOnMarket: number;
  taxesAnnual: number;
  heating: string;
  water: string;
  sewer: string;
  parking: string;
  basement: string;
  condoFees: number | null;
  sellerBrokerage: string;
  description: string;
};

const BROKERAGES = [
  "Keller Williams Select Realty",
  "Sample Harbour Realty",
  "Sample Dartmouth Realty",
  "Sample Basin Realty",
  "Sample Atlantic Homes",
];

const COMPACT: Compact[] = [
  row("schmidtville-birch-gold", "14 Birch & Gold Lane", "Schmidtville", "Halifax", "X0X 1A1", 689_000, 3, 2, 1680, 2200, "Row house", 1912, true, "ACTIVE", 44.6438, -63.5806, 12, 6120, "Heat pump", "Municipal", "Municipal", "Street", "Full", null, BROKERAGES[0], "Fictional sample. A made-up Schmidtville row house with a gold front door that does not exist. The street name is invented so this card cannot be confused with a home that is actually for sale."),
  row("south-end-harbourview", "88 Fictional Harbourview", "South End", "Halifax", "X0X 1A2", 1_245_000, 4, 3, 2800, 5400, "Detached", 1924, true, "ACTIVE", 44.6352, -63.5784, 6, 10840, "Oil hot water", "Municipal", "Municipal", "Garage", "Full", null, BROKERAGES[0], "Fictional sample. A South End house drawn for the demo, with a harbour view that lives only in this paragraph. Not a live listing-board record and not offered by any brokerage."),
  row("hydrostone-sample-row", "5 Sample Hydrostone Row", "Hydrostone", "Halifax", "X0X 1A3", 799_000, 3, 2.5, 1900, 2400, "Row house", 1920, false, "ACTIVE", 44.6621, -63.5934, 21, 7040, "Heat pump", "Municipal", "Municipal", "Street", "Partial", null, BROKERAGES[1], "Fictional sample. An imagined Hydrostone row, included so the North End of the peninsula has something to book. The civic address is not real."),
  row("north-end-demo-agricola", "220 Demo Agricola", "North End", "Halifax", "X0X 1A4", 549_000, 2, 1, 1100, 2800, "Detached", 1905, false, "ACTIVE", 44.6588, -63.5912, 34, 4980, "Electric baseboard", "Municipal", "Municipal", "None", "Partial", null, BROKERAGES[4], "Fictional sample. A small North End house used to show what happens when no seeded agent covers the neighbourhood. You should see an unmatched request if you book it."),
  row("west-end-imaginary-jubilee", "16 Imaginary Jubilee", "West End", "Halifax", "X0X 1A5", 625_000, 3, 2, 1540, 3100, "Semi-detached", 1938, false, "ACTIVE", 44.6461, -63.5948, 9, 5540, "Heat pump", "Municipal", "Municipal", "Driveway", "Full", null, BROKERAGES[0], "Fictional sample. A West End semi that exists only in this database. Book it on a weekday and the matcher should offer Milan Gonda."),
  row("dartmouth-not-a-real-portland", "9 Not-A-Real Portland", "Downtown Dartmouth", "Dartmouth", "X0X 1A6", 479_000, 2, 1, 980, null, "Condo", 2016, false, "ACTIVE", 44.6654, -63.5678, 4, 3120, "Heat pump", "Municipal", "Municipal", "Underground", "None", 385, BROKERAGES[2], "Fictional sample. A Dartmouth condo invented so Priya Sandhu has a listing in her service area. There is no unit 9 on a street of this name."),
  row("bedford-sample-basinview", "40 Sample Basinview", "Bedford", "Bedford", "X0X 1A7", 875_000, 4, 3, 2400, 7200, "Detached", 2004, true, "ACTIVE", 44.7268, -63.6672, 18, 7920, "Heat pump", "Municipal", "Municipal", "Garage", "Walkout", null, BROKERAGES[3], "Fictional sample. A Bedford family house with a view of a basin we made up. On a weekday Priya ranks above Owen because her sample rating is higher. On Sunday only Owen is on the schedule."),
  row("clayton-park-fictional-lacewood", "12 Fictional Lacewood", "Clayton Park", "Halifax", "X0X 1A8", 515_000, 3, 2, 1420, 3600, "Townhouse", 1998, false, "PENDING", 44.6628, -63.6551, 27, 4680, "Electric", "Municipal", "Municipal", "Driveway", "Partial", null, BROKERAGES[3], "Fictional sample. A Clayton Park townhouse for Owen MacLeod's territory. Lacewood Drive is a real road; this civic number and listing are not a property for sale."),
  row("downtown-demo-wellington", "3 Demo Wellington", "Downtown Halifax", "Halifax", "X0X 1A9", 399_000, 1, 1, 640, null, "Condo", 2019, false, "ACTIVE", 44.6481, -63.5755, 3, 2680, "Heat pump", "Municipal", "Municipal", "Underground", "None", 420, BROKERAGES[1], "Fictional sample. A one-bedroom downtown condo at a price chosen so the cashback math is easy to check. Not a real building."),
  row("spryfield-sample-herring", "77 Sample Herring", "Spryfield", "Halifax", "X0X 1B1", 429_000, 3, 1.5, 1280, 5000, "Detached", 1972, false, "ACTIVE", 44.6124, -63.6108, 41, 3920, "Oil furnace", "Municipal", "Municipal", "Driveway", "Full", null, BROKERAGES[3], "Fictional sample. A Spryfield bungalow invented for the demo. Owen covers Spryfield on Wednesday through Sunday."),
  row("waverley-sample-rocky", "18 Sample Rocky Lake", "Waverley", "Waverley", "X0X 1B2", 764_000, 4, 3, 2260, 18000, "Detached", 2011, true, "ACTIVE", 44.7762, -63.6084, 8, 6810, "Heat pump", "Well", "Septic", "Garage", "Walkout", null, BROKERAGES[2], "Fictional sample. A Waverley two-storey with a well and septic, invented so buyers can filter rural services. Not a real listing."),
  row("sackville-sample-first", "62 Sample First Lake", "Sackville", "Sackville", "X0X 1B3", 589_000, 3, 2, 1680, 6100, "Detached", 1989, false, "ACTIVE", 44.7751, -63.6788, 15, 5210, "Heat pump", "Municipal", "Municipal", "Driveway", "Full", null, BROKERAGES[3], "Fictional sample. A Sackville family home used to test suburban search. The street name is invented."),
  row("lower-sackville-demo-beaver", "11 Demo Beaver Bank Connector", "Lower Sackville", "Sackville", "X0X 1B4", 449_000, 3, 1, 1320, 5400, "Detached", 1978, false, "CONDITIONAL", 44.7614, -63.6842, 52, 4010, "Oil furnace", "Municipal", "Municipal", "Driveway", "Partial", null, BROKERAGES[4], "Fictional sample. A Lower Sackville bungalow marked conditional so status filters have something to hide."),
  row("fall-river-sample-lock", "27 Sample Lockview", "Fall River", "Fall River", "X0X 1B5", 918_000, 4, 3.5, 2680, 22000, "Detached", 2016, true, "ACTIVE", 44.8164, -63.6155, 11, 8340, "Heat pump", "Well", "Septic", "Garage", "Walkout", null, BROKERAGES[2], "Fictional sample. A Fall River home with a large sample lot. Well and septic are labelled so rural buyers can see those fields."),
  row("cole-harbour-demo-forest", "8 Demo Forest Hills", "Cole Harbour", "Cole Harbour", "X0X 1B6", 534_000, 3, 2, 1510, 5800, "Detached", 1994, false, "ACTIVE", 44.6722, -63.4968, 19, 4760, "Heat pump", "Municipal", "Municipal", "Driveway", "Full", null, BROKERAGES[2], "Fictional sample. A Cole Harbour house invented for east-side map coverage."),
  row("eastern-passage-sample-shore", "4 Sample Shore Road", "Eastern Passage", "Dartmouth", "X0X 1B7", 612_000, 3, 2, 1600, 8000, "Detached", 2001, false, "ACTIVE", 44.6128, -63.4812, 7, 5480, "Heat pump", "Municipal", "Municipal", "Driveway", "Partial", null, BROKERAGES[2], "Fictional sample. An Eastern Passage home with a made-up shoreline note. Not a waterfront listing in any registry."),
  row("timberlea-sample-governors", "33 Sample Governors", "Timberlea", "Timberlea", "X0X 1B8", 679_000, 4, 3, 2140, 7500, "Detached", 2008, false, "ACTIVE", 44.6581, -63.7422, 14, 5990, "Heat pump", "Municipal", "Municipal", "Garage", "Walkout", null, BROKERAGES[3], "Fictional sample. A Timberlea two-storey for west-side coverage. Invented address."),
  row("hammonds-plains-demo-kingswood", "19 Demo Kingswood", "Hammonds Plains", "Hammonds Plains", "X0X 1B9", 825_000, 4, 3, 2480, 12000, "Detached", 2013, true, "ACTIVE", 44.7348, -63.7841, 5, 7420, "Heat pump", "Well", "Septic", "Garage", "Full", null, BROKERAGES[3], "Fictional sample. A Hammonds Plains home used to show well and septic fields. Not for sale."),
  row("tantallon-sample-head", "2 Sample Head of St. Margaret's", "Tantallon", "Tantallon", "X0X 1C1", 1_085_000, 4, 3, 2920, 30000, "Detached", 2006, false, "ACTIVE", 44.6784, -63.9012, 23, 9120, "Propane", "Well", "Septic", "Garage", "Walkout", null, BROKERAGES[4], "Fictional sample. A Tantallon home at the western edge of the demo map. Coordinates are approximate and invented."),
  row("rockingham-demo-kearney", "15 Demo Kearney Lake", "Rockingham", "Halifax", "X0X 1C2", 701_000, 3, 2, 1760, 6400, "Detached", 1986, false, "ACTIVE", 44.6788, -63.6624, 16, 6280, "Heat pump", "Municipal", "Municipal", "Driveway", "Full", null, BROKERAGES[3], "Fictional sample. A Rockingham house between Clayton Park and Bedford. Invented civic address."),
  row("bedford-condo-sample-sunmill", "21 Sample Sunmill", "Bedford", "Bedford", "X0X 1C3", 429_000, 2, 2, 1040, null, "Condo", 2018, false, "ACTIVE", 44.7312, -63.6574, 2, 3340, "Heat pump", "Municipal", "Municipal", "Underground", "None", 365, BROKERAGES[2], "Fictional sample. A Bedford condo for buyers who want a lower price and monthly fees on the card."),
  row("dartmouth-north-sample-woodlawn", "50 Sample Woodlawn", "North Dartmouth", "Dartmouth", "X0X 1C4", 559_000, 3, 2, 1490, 5200, "Detached", 1982, false, "ACTIVE", 44.6941, -63.5418, 29, 4890, "Heat pump", "Municipal", "Municipal", "Driveway", "Full", null, BROKERAGES[2], "Fictional sample. A North Dartmouth house for Priya Sandhu's weekday coverage."),
  row("halifax-south-condo-demo-tower", "90 Demo Tower", "South End", "Halifax", "X0X 1C5", 735_000, 2, 2, 1180, null, "Condo", 2021, false, "ACTIVE", 44.6388, -63.5742, 1, 5120, "Heat pump", "Municipal", "Municipal", "Underground", "None", 610, BROKERAGES[0], "Fictional sample. A South End condo listed yesterday in demo time. Not a real tower."),
  row("sackville-town-sample-millwood", "7 Sample Millwood", "Sackville", "Sackville", "X0X 1C6", 389_000, 2, 1.5, 1180, 2400, "Townhouse", 2002, false, "ACTIVE", 44.7698, -63.6911, 10, 3480, "Electric", "Municipal", "Municipal", "Driveway", "Partial", null, BROKERAGES[4], "Fictional sample. A Sackville townhouse at a starter price for filter tests."),
  row("fairview-demo-dutch", "28 Demo Dutch Village", "Fairview", "Halifax", "X0X 1C7", 489_000, 3, 1, 1240, 4000, "Semi-detached", 1956, false, "SOLD", 44.6518, -63.6288, 60, 4210, "Oil furnace", "Municipal", "Municipal", "Driveway", "Partial", null, BROKERAGES[3], "Fictional sample. A Fairview semi marked sold so the status filter can hide it from the default active search."),
  row("waverley-mini-sample-park", "3 Sample Park Mini", "Waverley", "Waverley", "X0X 1C8", 219_000, 2, 1, 860, 4000, "Mini home", 2009, false, "ACTIVE", 44.7844, -63.6012, 13, 1680, "Electric", "Well", "Septic", "Pad", "None", 210, BROKERAGES[4], "Fictional sample. A Waverley mini home with pad fees, invented for property-type filters."),
  row("halifax-west-town-sample-quinpool", "44 Sample Quinpool Court", "West End", "Halifax", "X0X 1C9", 579_000, 3, 2, 1380, 1800, "Townhouse", 2014, false, "ACTIVE", 44.6442, -63.6011, 17, 5010, "Heat pump", "Municipal", "Municipal", "Garage", "Partial", null, BROKERAGES[1], "Fictional sample. A West End townhouse near a made-up court. Quinpool Road is real; this listing is not."),
  row("bedford-west-sample-hamshaw", "6 Sample Hamshaw", "Bedford", "Bedford", "X0X 1D1", 799_000, 4, 3, 2320, 8000, "Detached", 1999, false, "PENDING", 44.7411, -63.6788, 22, 7180, "Heat pump", "Municipal", "Municipal", "Garage", "Full", null, BROKERAGES[2], "Fictional sample. A Bedford west home marked pending so map pins can show more than active inventory."),
  row("dartmouth-condo-demo-portland-place", "12 Demo Portland Place", "Downtown Dartmouth", "Dartmouth", "X0X 1D2", 349_000, 1, 1, 710, null, "Condo", 2012, false, "ACTIVE", 44.6688, -63.5711, 25, 2460, "Electric", "Municipal", "Municipal", "Surface", "None", 295, BROKERAGES[2], "Fictional sample. A one-bedroom Dartmouth condo for price-sort checks."),
  row("fall-river-town-sample-inn", "9 Sample Inn Lane", "Fall River", "Fall River", "X0X 1D3", 469_000, 3, 2, 1460, 3200, "Townhouse", 2010, false, "ACTIVE", 44.8092, -63.6218, 31, 4120, "Heat pump", "Municipal", "Municipal", "Driveway", "Partial", null, BROKERAGES[2], "Fictional sample. A Fall River townhouse on municipal services, unlike the well-and-septic detached sample nearby."),
];

function row(
  slug: string,
  address: string,
  neighbourhood: Neighbourhood,
  city: string,
  postalCode: string,
  price: number,
  beds: number,
  baths: number,
  sqft: number,
  lotSqft: number | null,
  propertyType: string,
  yearBuilt: number,
  featured: boolean,
  status: string,
  lat: number,
  lng: number,
  daysOnMarket: number,
  taxesAnnual: number,
  heating: string,
  water: string,
  sewer: string,
  parking: string,
  basement: string,
  condoFees: number | null,
  sellerBrokerage: string,
  description: string,
): Compact {
  return {
    slug,
    address,
    neighbourhood,
    city,
    postalCode,
    price,
    beds,
    baths,
    sqft,
    lotSqft,
    propertyType,
    yearBuilt,
    featured,
    status,
    lat,
    lng,
    daysOnMarket,
    taxesAnnual,
    heating,
    water,
    sewer,
    parking,
    basement,
    condoFees,
    sellerBrokerage,
    description,
  };
}

function listedAtFromDom(daysOnMarket: number): string {
  const listed = new Date(Date.UTC(2026, 11, 19) - daysOnMarket * 86_400_000);
  return listed.toISOString();
}

function assessmentHistory(price: number): HistoryPoint[] {
  return [2023, 2024, 2025, 2026].map((year, index) => ({
    year,
    value: Math.round(price * (0.82 + index * 0.03)),
  }));
}

function taxHistory(taxesAnnual: number): HistoryPoint[] {
  return [2023, 2024, 2025, 2026].map((year, index) => ({
    year,
    value: index === 3 ? taxesAnnual : Math.round(taxesAnnual * (0.9 + index * 0.033)),
  }));
}

function addDays(isoDate: string, days: number): string {
  const next = new Date(`${isoDate}T00:00:00.000Z`);
  next.setUTCDate(next.getUTCDate() + days);
  return next.toISOString().slice(0, 10);
}

function priceHistory(price: number, listedAt: string, status: string, daysOnMarket: number, featured: boolean): PriceEvent[] {
  const listed = listedAt.slice(0, 10);
  const dropped = featured || price % 50_000 === 0 || daysOnMarket >= 21;
  const original = dropped ? Math.round(price * 1.04) : price;
  const events: PriceEvent[] = [{ date: listed, event: "Listed", price: original }];
  if (dropped) {
    events.push({
      date: addDays(listed, Math.max(3, Math.floor(daysOnMarket / 2))),
      event: "Price adjusted",
      price,
    });
  }
  if (status === "PENDING" || status === "CONDITIONAL" || status === "SOLD") {
    events.push({
      date: addDays(listed, Math.max(daysOnMarket - 1, 1)),
      event: status === "SOLD" ? "Sold (sample)" : "Status change",
      price,
    });
  }
  return events;
}

function featuresFor(item: Compact): string[] {
  const features = [item.heating, `${item.water} water`, `${item.sewer} sewer`, item.parking, `${item.basement} basement`];
  if (item.lotSqft && item.lotSqft > 10000) features.push("Large lot");
  if (item.water === "Well") features.push("Private well");
  if (item.condoFees) features.push("Condo fees apply");
  return features;
}

function toRecord(item: Compact, index: number): SampleListingRecord {
  const listedAt = listedAtFromDom(item.daysOnMarket);
  const photos: ListingPhoto[] = photosFor(item.slug, item.propertyType);
  const assessmentValue = Math.round(item.price * 0.91);
  return {
    id: `sample-${item.slug}`,
    slug: item.slug,
    address: item.address,
    neighbourhood: item.neighbourhood,
    city: item.city,
    province: "NS",
    postalCode: item.postalCode,
    municipality: "Halifax Regional Municipality",
    price: item.price,
    beds: item.beds,
    baths: item.baths,
    sqft: item.sqft,
    lotSqft: item.lotSqft,
    propertyType: item.propertyType,
    yearBuilt: item.yearBuilt,
    fakeMlsNumber: `SAMPLE-HX-${String(1001 + index).padStart(4, "0")}`,
    featured: item.featured,
    status: item.status,
    lat: item.lat,
    lng: item.lng,
    taxesAnnual: item.taxesAnnual,
    assessmentValue,
    daysOnMarket: item.daysOnMarket,
    listedAt,
    sellerBrokerage: item.sellerBrokerage,
    condoFees: item.condoFees,
    photos,
    description: item.description,
    heating: item.heating,
    water: item.water,
    sewer: item.sewer,
    parking: item.parking,
    basement: item.basement,
    pidSample: `SAMPLE-PID-${String(40000 + index)}`,
    features: featuresFor(item),
    assessmentHistory: assessmentHistory(item.price),
    taxHistory: taxHistory(item.taxesAnnual),
    priceHistory: priceHistory(item.price, listedAt, item.status, item.daysOnMarket, item.featured),
    source: "sample-idx",
  };
}

export const SAMPLE_LISTINGS: SampleListingRecord[] = COMPACT.map(toRecord);

export function sampleListingBySlug(slug: string): SampleListingRecord | null {
  return SAMPLE_LISTINGS.find((listing) => listing.slug === slug) ?? null;
}
