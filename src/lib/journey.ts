export const JOURNEY_PHASES = ["Showing", "Offer", "Conditions", "Closing"] as const;

export type JourneyPhase = (typeof JOURNEY_PHASES)[number];

export type JourneyTaskTemplate = {
  phase: JourneyPhase;
  title: string;
  detail: string;
  advice: string;
};

export const JOURNEY_TASKS: JourneyTaskTemplate[] = [
  {
    phase: "Showing",
    title: "Tour the home",
    detail: "Walk the property with your realtor and note condition, light, noise, and how the rooms actually live.",
    advice: "Bring a short must-have list. A showing is a first look. It is not a promise to buy.",
  },
  {
    phase: "Showing",
    title: "Decide whether to pursue it",
    detail: "Compare the home with your budget, your commute, and the other places you have already seen.",
    advice:
      "Ask your realtor what similar homes in this neighbourhood have sold for. Those figures are context for an offer, not a guaranteed price.",
  },
  {
    phase: "Offer",
    title: "Shape the offer",
    detail: "Choose a price, a deposit, a closing date, and the conditions you still need, with your realtor.",
    advice:
      "Inspection and financing conditions are how buyers limit risk. Your realtor prepares the offer. A lawyer can review it if you ask. This demo cannot.",
  },
  {
    phase: "Offer",
    title: "Submit the offer and track the reply",
    detail: "Your realtor presents the offer. The seller may accept it, counter it, or decline it.",
    advice: "Keep every counter in writing. Do not remove a condition you do not understand.",
  },
  {
    phase: "Conditions",
    title: "Book a home inspection",
    detail: "Hire an inspector to look at structure, moisture, electrical, plumbing, and the roof.",
    advice:
      "Go to the inspection if you can. While the condition is open, the report is leverage to renegotiate, request repairs, or walk away.",
  },
  {
    phase: "Conditions",
    title: "Book a radon test",
    detail: "Many Nova Scotia homes have elevated radon. A test measures the level in this house.",
    advice:
      "Health Canada publishes a radon guideline. A high reading is a mitigation and negotiation topic to raise before you waive conditions.",
  },
  {
    phase: "Conditions",
    title: "Confirm financing",
    detail: "Your mortgage broker or lender confirms the loan against this property and your documents.",
    advice: "A pre-approval is not a final approval. The lender still reviews this home.",
  },
  {
    phase: "Conditions",
    title: "Request an insurance quote",
    detail: "Get a home insurance quote before you waive conditions or send closing funds.",
    advice:
      "Insurers often ask about oil tanks, the roof, and claims history. If a quote falls through, closing can be at risk.",
  },
  {
    phase: "Closing",
    title: "Retain a real estate lawyer",
    detail: "In Nova Scotia a lawyer handles title, the deed, adjustments, and the flow of funds.",
    advice: "Your realtor coordinates dates. The lawyer gives the legal advice. This app does not.",
  },
  {
    phase: "Closing",
    title: "Review the closing statement",
    detail: "Check the adjustments, the deposit credit, and the amount you still need to bring.",
    advice: "Ask the lawyer to explain any line you do not recognize before you transfer funds.",
  },
  {
    phase: "Closing",
    title: "Final walkthrough and keys",
    detail: "Visit once more, complete with your lawyer, and pick up the keys.",
    advice: "Confirm that agreed repairs were done and that the fixtures you bought are still there.",
  },
];
