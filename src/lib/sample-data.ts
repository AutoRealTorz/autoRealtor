import { NEIGHBOURHOODS, type Neighbourhood } from "./neighbourhoods";

export const DEMO_PASSWORD = "demo1234";
export const DEMO_EMAIL_SUFFIX = "@demo.autorealtor.test";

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
    email: "avery@demo.autorealtor.test",
    blurb: "Sample buyer with one purchase already underway",
  },
  {
    role: "REALTOR",
    name: "Milan Gonda",
    email: "milan@demo.autorealtor.test",
    blurb: "Keller Williams Select Realty · peninsula",
  },
  {
    role: "REALTOR",
    name: "Camille Boudreau",
    email: "camille@demo.autorealtor.test",
    blurb: "Fictional realtor · South End and downtown",
  },
  {
    role: "REALTOR",
    name: "Priya Sandhu",
    email: "priya@demo.autorealtor.test",
    blurb: "Fictional realtor · Dartmouth and Bedford",
  },
  {
    role: "REALTOR",
    name: "Owen MacLeod",
    email: "owen@demo.autorealtor.test",
    blurb: "Fictional realtor · Clayton Park, Spryfield, Bedford",
  },
  {
    role: "ADMIN",
    name: "Riley Quinn",
    email: "admin@demo.autorealtor.test",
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
    email: "milan@demo.autorealtor.test",
    licenceNumber: "SAMPLE-NS-2401",
    brokerage: "Keller Williams Select Realty",
    bio: "Milan Gonda is a realtor with Keller Williams Select Realty in Halifax and the owner of this portfolio demo. The licence number, rating, and review count on this profile are sample data, not a Nova Scotia Real Estate Commission record.",
    rating: 4.9,
    reviewCount: 128,
    areas: ["Downtown Halifax", "Schmidtville", "South End", "West End"],
    windows: windows([1, 2, 3, 4, 5, 6], 9, 18),
  },
  {
    email: "camille@demo.autorealtor.test",
    licenceNumber: "SAMPLE-NS-2402",
    brokerage: "Sample Harbour Realty",
    bio: "Camille Boudreau is a fictional realtor used so the matcher has a second peninsula option. Her licence, brokerage, rating, and reviews are invented.",
    rating: 4.7,
    reviewCount: 86,
    areas: ["South End", "Downtown Halifax", "Hydrostone"],
    windows: windows([2, 3, 4, 5, 6], 10, 18),
  },
  {
    email: "priya@demo.autorealtor.test",
    licenceNumber: "SAMPLE-NS-2403",
    brokerage: "Sample Dartmouth Realty",
    bio: "Priya Sandhu is a fictional realtor covering Dartmouth and Bedford in this demo. Nothing on this profile is a real licence or a real brokerage.",
    rating: 4.8,
    reviewCount: 102,
    areas: ["Downtown Dartmouth", "North Dartmouth", "Bedford"],
    windows: windows([1, 2, 3, 4, 5], 9, 17),
  },
  {
    email: "owen@demo.autorealtor.test",
    licenceNumber: "SAMPLE-NS-2404",
    brokerage: "Sample Basin Realty",
    bio: "Owen MacLeod is a fictional realtor for Clayton Park, Fairview, Spryfield, and Bedford, including Sundays. Invented for the matcher.",
    rating: 4.6,
    reviewCount: 64,
    areas: ["Clayton Park", "Fairview", "Spryfield", "Bedford"],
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

export const LISTINGS: ListingSeed[] = [
  {
    slug: "schmidtville-birch-gold",
    address: "14 Birch & Gold Lane",
    neighbourhood: "Schmidtville",
    city: "Halifax",
    postalCode: "X0X 1A1",
    price: 689_000,
    beds: 3,
    baths: 2,
    sqft: 1680,
    propertyType: "Row house",
    yearBuilt: 1912,
    description:
      "Fictional sample. A made-up Schmidtville row house with a gold front door that does not exist. The street name is invented so this card cannot be confused with a home that is actually for sale.",
    fakeMlsNumber: "SAMPLE-HX-1001",
    featured: true,
  },
  {
    slug: "south-end-harbourview",
    address: "88 Fictional Harbourview",
    neighbourhood: "South End",
    city: "Halifax",
    postalCode: "X0X 1A2",
    price: 1_245_000,
    beds: 4,
    baths: 3,
    sqft: 2800,
    propertyType: "Detached",
    yearBuilt: 1924,
    description:
      "Fictional sample. A South End house drawn for the demo, with a harbour view that lives only in this paragraph. Not an MLS listing and not offered by any brokerage.",
    fakeMlsNumber: "SAMPLE-HX-1002",
    featured: true,
  },
  {
    slug: "hydrostone-sample-row",
    address: "5 Sample Hydrostone Row",
    neighbourhood: "Hydrostone",
    city: "Halifax",
    postalCode: "X0X 1A3",
    price: 799_000,
    beds: 3,
    baths: 2.5,
    sqft: 1900,
    propertyType: "Row house",
    yearBuilt: 1920,
    description:
      "Fictional sample. An imagined Hydrostone row, included so the North End of the peninsula has something to book. The civic address is not real.",
    fakeMlsNumber: "SAMPLE-HX-1003",
    featured: false,
  },
  {
    slug: "north-end-demo-agricola",
    address: "220 Demo Agricola",
    neighbourhood: "North End",
    city: "Halifax",
    postalCode: "X0X 1A4",
    price: 549_000,
    beds: 2,
    baths: 1,
    sqft: 1100,
    propertyType: "Detached",
    yearBuilt: 1905,
    description:
      "Fictional sample. A small North End house used to show what happens when no seeded realtor covers the neighbourhood. You should see an unmatched request if you book it.",
    fakeMlsNumber: "SAMPLE-HX-1004",
    featured: false,
  },
  {
    slug: "west-end-imaginary-jubilee",
    address: "16 Imaginary Jubilee",
    neighbourhood: "West End",
    city: "Halifax",
    postalCode: "X0X 1A5",
    price: 625_000,
    beds: 3,
    baths: 2,
    sqft: 1540,
    propertyType: "Semi-detached",
    yearBuilt: 1938,
    description:
      "Fictional sample. A West End semi that exists only in this database. Book it on a weekday and the matcher should offer Milan Gonda.",
    fakeMlsNumber: "SAMPLE-HX-1005",
    featured: false,
  },
  {
    slug: "dartmouth-not-a-real-portland",
    address: "9 Not-A-Real Portland",
    neighbourhood: "Downtown Dartmouth",
    city: "Dartmouth",
    postalCode: "X0X 1A6",
    price: 479_000,
    beds: 2,
    baths: 1,
    sqft: 980,
    propertyType: "Condo",
    yearBuilt: 2016,
    description:
      "Fictional sample. A Dartmouth condo invented so Priya Sandhu has a listing in her service area. There is no unit 9 on a street of this name.",
    fakeMlsNumber: "SAMPLE-HX-1006",
    featured: false,
  },
  {
    slug: "bedford-sample-basinview",
    address: "40 Sample Basinview",
    neighbourhood: "Bedford",
    city: "Bedford",
    postalCode: "X0X 1A7",
    price: 875_000,
    beds: 4,
    baths: 3,
    sqft: 2400,
    propertyType: "Detached",
    yearBuilt: 2004,
    description:
      "Fictional sample. A Bedford family house with a view of a basin we made up. On a weekday Priya ranks above Owen because her sample rating is higher. On Sunday only Owen is on the schedule.",
    fakeMlsNumber: "SAMPLE-HX-1007",
    featured: true,
  },
  {
    slug: "clayton-park-fictional-lacewood",
    address: "12 Fictional Lacewood",
    neighbourhood: "Clayton Park",
    city: "Halifax",
    postalCode: "X0X 1A8",
    price: 515_000,
    beds: 3,
    baths: 2,
    sqft: 1420,
    propertyType: "Townhouse",
    yearBuilt: 1998,
    description:
      "Fictional sample. A Clayton Park townhouse for Owen MacLeod's territory. Lacewood Drive is a real road; this civic number and listing are not a property for sale.",
    fakeMlsNumber: "SAMPLE-HX-1008",
    featured: false,
  },
  {
    slug: "downtown-demo-wellington",
    address: "3 Demo Wellington",
    neighbourhood: "Downtown Halifax",
    city: "Halifax",
    postalCode: "X0X 1A9",
    price: 399_000,
    beds: 1,
    baths: 1,
    sqft: 640,
    propertyType: "Condo",
    yearBuilt: 2019,
    description:
      "Fictional sample. A one-bedroom downtown condo at a price chosen so the cashback math is easy to check. Not a real building.",
    fakeMlsNumber: "SAMPLE-HX-1009",
    featured: false,
  },
  {
    slug: "spryfield-sample-herring",
    address: "77 Sample Herring",
    neighbourhood: "Spryfield",
    city: "Halifax",
    postalCode: "X0X 1B1",
    price: 429_000,
    beds: 3,
    baths: 1.5,
    sqft: 1280,
    propertyType: "Detached",
    yearBuilt: 1972,
    description:
      "Fictional sample. A Spryfield bungalow invented for the demo. Owen covers Spryfield on Wednesday through Sunday.",
    fakeMlsNumber: "SAMPLE-HX-1010",
    featured: false,
  },
];

export const SEEDED_NEIGHBOURHOODS = NEIGHBOURHOODS;
