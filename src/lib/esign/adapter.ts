export type ESignAcceptance = {
  kind: "WWREI" | "BBA" | "REBATE_SCHEDULE";
  signedName: string;
  textShown: string;
  signedAt: Date;
  actorId: string;
};

export interface ESignAdapter {
  id: string;
  recordAcceptance(input: Omit<ESignAcceptance, "signedAt"> & { signedAt?: Date }): Promise<ESignAcceptance>;
}

/** Demo e-sign: typed name + timestamp. Swap for a vendor envelope later. */
export class DemoESignAdapter implements ESignAdapter {
  id = "demo-esign";

  async recordAcceptance(input: Omit<ESignAcceptance, "signedAt"> & { signedAt?: Date }): Promise<ESignAcceptance> {
    const signedName = input.signedName.trim();
    if (signedName.length < 2) {
      throw new Error("Type your full name to record this demo signature.");
    }
    return {
      ...input,
      signedName,
      signedAt: input.signedAt ?? new Date(),
    };
  }
}

export function getESignAdapter(): ESignAdapter {
  return new DemoESignAdapter();
}
