import { describe, expect, it } from "vitest";
import { assertNoRawIdPayload, buildRebateSchedule, complianceChecklist, countdownLabel } from "./compliance";

describe("transaction compliance", () => {
  it("attaches a written rebate schedule with brokerage payment over $500", () => {
    const schedule = buildRebateSchedule(500_000, 2.5);
    expect(schedule.estimatedRebate).toBe(6250);
    expect(schedule.paidByBrokerageIfOver500).toBe(true);
    expect(schedule.terms.join(" ")).toMatch(/brokerage/);
  });

  it("marks the broker queue complete only when every item is done", () => {
    const open = complianceChecklist({
      wwreiAcknowledgedAt: new Date(),
      bbaSignedAt: new Date(),
      rebateSignedAt: new Date(),
      brokerRebateApprovedAt: null,
      fintracStatus: "NOT_STARTED",
    });
    expect(open.complete).toBe(false);
    const done = complianceChecklist({
      wwreiAcknowledgedAt: new Date(),
      bbaSignedAt: new Date(),
      rebateSignedAt: new Date(),
      brokerRebateApprovedAt: new Date(),
      fintracStatus: "VERIFIED",
    });
    expect(done.complete).toBe(true);
  });

  it("refuses FINTRAC payloads that look like raw ID numbers", () => {
    expect(() => assertNoRawIdPayload({ idNumber: "A123" })).toThrow(/vendor reference/);
    expect(() => assertNoRawIdPayload({ vendorRef: "demo-fintrac-1" })).not.toThrow();
  });

  it("counts down to a condition due date", () => {
    const now = new Date("2026-12-19T12:00:00.000Z");
    expect(countdownLabel(new Date("2026-12-21T12:00:00.000Z"), now)).toMatch(/2 days left/);
  });
});
