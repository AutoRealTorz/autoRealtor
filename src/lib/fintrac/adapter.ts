import { FINTRAC_STATUS } from "@/lib/compliance";

export type FintracVerification = {
  status: string;
  vendorRef: string;
  method: string;
  verifiedAt: Date | null;
};

export interface FintracAdapter {
  id: string;
  startDemoVerification(fileId: string): Promise<FintracVerification>;
}

/**
 * Demo FINTRAC adapter. Records status and a vendor reference only.
 * Never accept, store, or return raw government ID numbers or images.
 */
export class DemoFintracAdapter implements FintracAdapter {
  id = "demo-fintrac";

  async startDemoVerification(fileId: string): Promise<FintracVerification> {
    return {
      status: FINTRAC_STATUS.VERIFIED,
      vendorRef: `demo-fintrac-${fileId.slice(-8)}`,
      method: "VENDOR_DEMO",
      verifiedAt: new Date(),
    };
  }
}

export function getFintracAdapter(): FintracAdapter {
  return new DemoFintracAdapter();
}
