export type MessageVars = {
  buyerFirstName: string;
  listingAddress: string;
  preferredTimes: string;
  realtorName?: string;
  confirmedTime?: string;
  brokerage: string;
};

export type RenderedMessage = {
  template: string;
  subject: string;
  emailBody: string;
  smsBody: string;
};

const BROKERAGE = "Keller Williams Select Realty";

export function renderShowingRequested(vars: MessageVars): RenderedMessage {
  const first = vars.buyerFirstName || "there";
  return {
    template: "showing_requested",
    subject: `We received your showing request for ${vars.listingAddress}`,
    emailBody: [
      `Hi ${first},`,
      "",
      `We received your request to see ${vars.listingAddress}.`,
      `Preferred times: ${vars.preferredTimes}.`,
      "",
      "A licensed realtor with the brokerage will confirm a time. This message is a demo confirmation, not a booked appointment with the listing brokerage.",
      "",
      `autoRealtor · a program of ${vars.brokerage || BROKERAGE}`,
      "You received this because you asked to book a showing. Reply STOP to marketing texts. Transactional confirmations about this request will still be sent.",
    ].join("\n"),
    smsBody: `autoRealtor: We got your showing request for ${vars.listingAddress}. A licensed realtor will confirm shortly. ${vars.brokerage || BROKERAGE}.`,
  };
}

export function renderRealtorAccepted(vars: MessageVars): RenderedMessage {
  const first = vars.buyerFirstName || "there";
  const realtor = vars.realtorName || "Your realtor";
  return {
    template: "realtor_accepted",
    subject: `${realtor} accepted your showing request`,
    emailBody: [
      `Hi ${first},`,
      "",
      `${realtor} accepted the showing request for ${vars.listingAddress}.`,
      "The time still needs to be confirmed with the listing brokerage. We will send another note when it is confirmed.",
      "",
      `autoRealtor · ${vars.brokerage || BROKERAGE}`,
    ].join("\n"),
    smsBody: `autoRealtor: ${realtor} accepted your request for ${vars.listingAddress}. Time confirmation is next.`,
  };
}

export function renderShowingConfirmed(vars: MessageVars): RenderedMessage {
  const first = vars.buyerFirstName || "there";
  const when = vars.confirmedTime || vars.preferredTimes;
  return {
    template: "showing_confirmed",
    subject: `Showing confirmed for ${vars.listingAddress}`,
    emailBody: [
      `Hi ${first},`,
      "",
      `Your showing at ${vars.listingAddress} is confirmed for ${when}.`,
      vars.realtorName ? `${vars.realtorName} will meet you there.` : "Your realtor will meet you there.",
      "",
      "Please review the Working With the Real Estate Industry disclosure before the visit if you have not already.",
      "",
      `autoRealtor · ${vars.brokerage || BROKERAGE}`,
    ].join("\n"),
    smsBody: `autoRealtor: Showing confirmed at ${vars.listingAddress} for ${when.replace(/\.$/, "")}.`,
  };
}

export function renderAccountCreated(vars: MessageVars): RenderedMessage {
  const first = vars.buyerFirstName || "there";
  return {
    template: "account_created",
    subject: "Your autoRealtor buyer account is ready",
    emailBody: [
      `Hi ${first},`,
      "",
      "We created a buyer account so you can track this showing, saved homes, and your cashback estimate.",
      "You are signed in on this device. You can set a password later from the buyer portal.",
      "",
      `autoRealtor · ${vars.brokerage || BROKERAGE}`,
    ].join("\n"),
    smsBody: `autoRealtor: Your buyer account is ready. You can track showings and saved homes in the portal.`,
  };
}
