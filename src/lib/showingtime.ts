export type ShowingTimeDetails = {
  mlsNumber: string;
  address: string;
  buyerWindow: string;
  brokerage: string;
  realtorName: string;
  buyerName: string;
};

export function formatShowingTimeCopy(details: ShowingTimeDetails): string {
  return [
    "ShowingTime booking helper (copy into ShowingTime; Gondova does not submit the appointment)",
    `Sample ID: ${details.mlsNumber}`,
    `Address: ${details.address}`,
    `Buyer window: ${details.buyerWindow}`,
    `Buyer: ${details.buyerName}`,
    `Brokerage: ${details.brokerage}`,
    `Agent: ${details.realtorName}`,
  ].join("\n");
}

export const SHOWING_PROGRESSION = [
  "REQUESTED",
  "CLAIMED",
  "BOOKED_IN_SHOWINGTIME",
  "CONFIRMED",
  "COMPLETED",
] as const;
