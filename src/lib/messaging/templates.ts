import { commercialFooter, senderIdentification, smsSenderIdentification, unsubscribeUrl } from "@/lib/casl";

export type MessageVars = {
  buyerFirstName: string;
  listingAddress: string;
  preferredTimes: string;
  realtorName?: string;
  confirmedTime?: string;
  brokerage: string;
  unsubscribeToken?: string;
  origin?: string;
  searchName?: string;
  alertSummary?: string;
  claimUrl?: string;
  resetUrl?: string;
  verifyUrl?: string;
};

export type RenderedMessage = {
  template: string;
  subject: string;
  emailBody: string;
  smsBody: string;
  commercial?: boolean;
};

const BROKERAGE = "Keller Williams Select Realty";

function transactionalFooter(): string {
  return `\n\n${senderIdentification()}\nThis is a transactional confirmation about a request you made.`;
}

function transactionalSms(body: string): string {
  return `${body} ${smsSenderIdentification()}. Transactional message.`;
}

function commercialClose(vars: MessageVars): string {
  if (!vars.unsubscribeToken) {
    return `\n\n${senderIdentification()}\nUnsubscribe from the Gondova consent centre.`;
  }
  return commercialFooter(vars.unsubscribeToken, vars.origin);
}

function commercialSms(body: string, vars: MessageVars): string {
  const unsubscribe = vars.unsubscribeToken
    ? `Unsubscribe: ${unsubscribeUrl(vars.unsubscribeToken, vars.origin)}.`
    : "Unsubscribe from the Gondova consent centre.";
  return `${body} ${smsSenderIdentification()}. ${unsubscribe}`;
}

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
      "A licensed agent with the brokerage will confirm a time. This message is a demo confirmation, not a booked appointment with the listing brokerage.",
      transactionalFooter(),
    ].join("\n"),
    smsBody: transactionalSms(
      `Gondova: We got your showing request for ${vars.listingAddress}. A licensed agent will confirm shortly. ${vars.brokerage || BROKERAGE}.`,
    ),
  };
}

export function renderRealtorAccepted(vars: MessageVars): RenderedMessage {
  const first = vars.buyerFirstName || "there";
  const realtor = vars.realtorName || "Your agent";
  return {
    template: "realtor_accepted",
    subject: `${realtor} claimed your showing request`,
    emailBody: [
      `Hi ${first},`,
      "",
      `${realtor} claimed the showing request for ${vars.listingAddress}.`,
      "The time still needs to be booked with the listing brokerage in ShowingTime. We will send another note when it is confirmed.",
      transactionalFooter(),
    ].join("\n"),
    smsBody: transactionalSms(`Gondova: ${realtor} claimed your request for ${vars.listingAddress}. ShowingTime booking is next.`),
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
      vars.realtorName ? `${vars.realtorName} will meet you there.` : "Your licensed agent will meet you there.",
      "",
      "Please review the Working With the Real Estate Industry disclosure before the visit if you have not already.",
      transactionalFooter(),
    ].join("\n"),
    smsBody: transactionalSms(`Gondova: Showing confirmed at ${vars.listingAddress} for ${when.replace(/\.$/, "")}.`),
  };
}

export function renderAccountCreated(vars: MessageVars): RenderedMessage {
  const first = vars.buyerFirstName || "there";
  const claim = vars.claimUrl || "/claim";
  return {
    template: "account_created",
    subject: "Claim your Gondova buyer account",
    emailBody: [
      `Hi ${first},`,
      "",
      "We recorded a buyer account so you can track this showing, saved homes, saved searches, and your cashback estimate.",
      "This email is not verified yet, and you are not signed in. Open the claim link, then set a password:",
      claim,
      "The link expires in 24 hours. If you did not request a showing, ignore this message.",
      transactionalFooter(),
    ].join("\n"),
    smsBody: transactionalSms(`Gondova: Claim your buyer account and set a password: ${claim}`),
  };
}

export function renderEmailVerification(vars: MessageVars): RenderedMessage {
  const first = vars.buyerFirstName || "there";
  const verify = vars.verifyUrl || "/verify-email";
  return {
    template: "email_verification",
    subject: "Verify your Gondova email",
    emailBody: [
      `Hi ${first},`,
      "",
      "Confirm this email to finish creating your Gondova buyer account.",
      verify,
      "The link expires in 24 hours. If you did not create an account, ignore this message.",
      transactionalFooter(),
    ].join("\n"),
    smsBody: transactionalSms(`Gondova: Verify your email: ${verify}`),
  };
}

export function renderPhoneOtp(code: string): RenderedMessage {
  return {
    template: "phone_otp",
    subject: "Your Gondova verification code",
    emailBody: [`Your Gondova verification code is ${code}.`, "It expires in 10 minutes.", transactionalFooter()].join("\n"),
    smsBody: transactionalSms(`Gondova verification code: ${code}. It expires in 10 minutes.`),
  };
}

export function renderPasswordReset(vars: MessageVars): RenderedMessage {
  const first = vars.buyerFirstName || "there";
  const reset = vars.resetUrl || "/reset-password";
  return {
    template: "password_reset",
    subject: "Reset your Gondova password",
    emailBody: [
      `Hi ${first},`,
      "",
      "Use this link to choose a new password. It expires in one hour.",
      reset,
      "If you did not ask for a reset, ignore this message.",
      transactionalFooter(),
    ].join("\n"),
    smsBody: transactionalSms(`Gondova: Reset your password: ${reset}`),
  };
}

export function renderShowingCancelled(vars: MessageVars): RenderedMessage {
  const realtor = vars.realtorName || "there";
  return {
    template: "showing_cancelled",
    subject: `Showing cancelled for ${vars.listingAddress}`,
    emailBody: [
      `Hi ${realtor},`,
      "",
      `The buyer cancelled the showing at ${vars.listingAddress} (${vars.preferredTimes}).`,
      transactionalFooter(),
    ].join("\n"),
    smsBody: transactionalSms(`Gondova: The buyer cancelled the showing at ${vars.listingAddress}.`),
  };
}

export function renderSavedSearchAlert(vars: MessageVars): RenderedMessage {
  const first = vars.buyerFirstName || "there";
  return {
    template: "saved_search_alert",
    commercial: true,
    subject: `Saved search alert: ${vars.searchName || "your search"}`,
    emailBody: [
      `Hi ${first},`,
      "",
      vars.alertSummary || "A sample listing matches your saved search.",
      "",
      "You asked for these alerts. This is a commercial message under CASL.",
      commercialClose(vars),
    ].join("\n"),
    smsBody: commercialSms(
      `Gondova alert: ${vars.alertSummary || "A home matches your saved search."} ${vars.brokerage || BROKERAGE}.`,
      vars,
    ),
  };
}

export function renderOfferEscalated(vars: MessageVars): RenderedMessage {
  const first = vars.buyerFirstName || "there";
  return {
    template: "offer_escalated",
    subject: `Your showing request for ${vars.listingAddress} moved to the next agent`,
    emailBody: [
      `Hi ${first},`,
      "",
      `The previous licensed agent did not claim ${vars.listingAddress} in time. We offered it to the next available matched licensed agent.`,
      transactionalFooter(),
    ].join("\n"),
    smsBody: transactionalSms(`Gondova: Your showing request for ${vars.listingAddress} moved to the next licensed agent.`),
  };
}

export function renderFallbackQueued(vars: MessageVars): RenderedMessage {
  const first = vars.buyerFirstName || "there";
  return {
    template: "fallback_queued",
    subject: `Broker follow-up for ${vars.listingAddress}`,
    emailBody: [
      `Hi ${first},`,
      "",
      `No matched licensed agent claimed the showing for ${vars.listingAddress}. The request is in the broker fallback queue.`,
      transactionalFooter(),
    ].join("\n"),
    smsBody: transactionalSms(`Gondova: No licensed agent claimed ${vars.listingAddress}. The brokerage will follow up.`),
  };
}
