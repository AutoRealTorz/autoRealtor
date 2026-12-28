import { isFictionalAgentSeedEnabled } from "./demo-mode";
import { isFictionalAgentEmail } from "./fictional-agents";
import { SAMPLE_LISTINGS } from "./listings/sample-feed";
import { NEIGHBOURHOODS, type Neighbourhood } from "./neighbourhoods";

export const DEMO_PASSWORD = "demo1234";
export const DEMO_EMAIL_SUFFIX = "@demo.gondova.ca";

export type DemoAccount = {
  role: "BUYER" | "REALTOR" | "ADMIN";
  name: string;
  email: string;
  blurb: string;
};

export const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    role: "BUYER",
    name: "Avery Chen",
    email: "avery@demo.gondova.ca",
    blurb: "Sample buyer with one purchase already underway",
  },
  {
    role: "REALTOR",
    name: "Milan Gonda",
    email: "milan@demo.gondova.ca",
    blurb: "Keller Williams Select Realty · peninsula",
  },
  {
    role: "REALTOR",
    name: "Camille Boudreau",
    email: "camille@demo.gondova.ca",
    blurb: "Fictional agent · South End and downtown",
  },
  {
    role: "REALTOR",
    name: "Priya Sandhu",
    email: "priya@demo.gondova.ca",
    blurb: "Fictional agent · Dartmouth and Bedford",
  },
  {
    role: "REALTOR",
    name: "Owen MacLeod",
    email: "owen@demo.gondova.ca",
    blurb: "Fictional agent · Clayton Park, Spryfield, Bedford",
  },
  {
    role: "ADMIN",
    name: "Riley Quinn",
    email: "admin@demo.gondova.ca",
    blurb: "Sample admin · every booking",
  },
];

type WindowSeed = { dayOfWeek: number; startMinutes: number; endMinutes: number };

function windows(days: number[], startHour: number, endHour: number): WindowSeed[] {
  return days.map((dayOfWeek) => ({
    dayOfWeek,
    startMinutes: startHour * 60,
    endMinutes: endHour * 60,
  }));
}

export type RealtorSeed = {
  email: string;
  licenceNumber: string;
  brokerage: string;
  bio: string;
  rating: number;
  reviewCount: number;
  areas: Neighbourhood[];
  windows: WindowSeed[];
};

export const REALTORS: RealtorSeed[] = [
  {
    email: "milan@demo.gondova.ca",
    licenceNumber: "SAMPLE-NS-2401",
    brokerage: "Keller Williams Select Realty",
    bio: "Milan Gonda is a real estate agent with Keller Williams Select Realty in Halifax and the owner of this portfolio demo. The licence number, rating, and review count on this profile are sample data, not a Nova Scotia Real Estate Commission record.",
    rating: 4.9,
    reviewCount: 128,
    areas: ["Downtown Halifax", "Schmidtville", "South End", "West End", "Rockingham"],
    windows: windows([1, 2, 3, 4, 5, 6], 9, 18),
  },
  {
    email: "camille@demo.gondova.ca",
    licenceNumber: "SAMPLE-NS-2402",
    brokerage: "Sample Harbour Realty",
    bio: "Camille Boudreau is a fictional agent used so the matcher has a second peninsula option. Her licence, brokerage, rating, and reviews are invented.",
    rating: 4.7,
    reviewCount: 86,
    areas: ["South End", "Downtown Halifax", "Hydrostone"],
    windows: windows([2, 3, 4, 5, 6], 10, 18),
  },
  {
    email: "priya@demo.gondova.ca",
    licenceNumber: "SAMPLE-NS-2403",
    brokerage: "Sample Dartmouth Realty",
    bio: "Priya Sandhu is a fictional agent covering Dartmouth and Bedford in this demo. Nothing on this profile is a real licence or a real brokerage.",
    rating: 4.8,
    reviewCount: 102,
    areas: ["Downtown Dartmouth", "North Dartmouth", "Bedford", "Waverley", "Fall River", "Cole Harbour", "Eastern Passage"],
    windows: windows([1, 2, 3, 4, 5], 9, 17),
  },
  {
    email: "owen@demo.gondova.ca",
    licenceNumber: "SAMPLE-NS-2404",
    brokerage: "Sample Basin Realty",
    bio: "Owen MacLeod is a fictional agent for Clayton Park, Fairview, Spryfield, and Bedford, including Sundays. Invented for the matcher.",
    rating: 4.6,
    reviewCount: 64,
    areas: [
      "Clayton Park",
      "Fairview",
      "Spryfield",
      "Bedford",
      "Sackville",
      "Lower Sackville",
      "Timberlea",
      "Hammonds Plains",
      "Tantallon",
      "Rockingham",
    ],
    windows: windows([0, 3, 4, 5, 6], 11, 19),
  },
];

export type ListingSeed = {
  slug: string;
  address: string;
  neighbourhood: Neighbourhood;
  city: string;
  postalCode: string;
  price: number;
  beds: number;
  baths: number;
  sqft: number;
  propertyType: string;
  yearBuilt: number;
  description: string;
  fakeMlsNumber: string;
  featured: boolean;
};

export const LISTINGS: ListingSeed[] = SAMPLE_LISTINGS.map((listing) => ({
  slug: listing.slug,
  address: listing.address,
  neighbourhood: listing.neighbourhood as Neighbourhood,
  city: listing.city,
  postalCode: listing.postalCode,
  price: listing.price,
  beds: listing.beds,
  baths: listing.baths,
  sqft: listing.sqft,
  propertyType: listing.propertyType,
  yearBuilt: listing.yearBuilt,
  description: listing.description,
  fakeMlsNumber: listing.fakeMlsNumber,
  featured: listing.featured,
}));

export const SEEDED_NEIGHBOURHOODS = NEIGHBOURHOODS;

export function seededDemoAccounts(): DemoAccount[] {
  if (isFictionalAgentSeedEnabled()) return DEMO_ACCOUNTS;
  return DEMO_ACCOUNTS.filter((account) => !isFictionalAgentEmail(account.email));
}

export function seededRealtors(): RealtorSeed[] {
  const realtors = isFictionalAgentSeedEnabled()
    ? REALTORS
    : REALTORS.filter((realtor) => !isFictionalAgentEmail(realtor.email));
  if (isFictionalAgentSeedEnabled()) return realtors;
  return realtors.map((realtor) =>
    realtor.email === "milan@demo.gondova.ca" ? { ...realtor, areas: [...NEIGHBOURHOODS] } : realtor,
  );
}
