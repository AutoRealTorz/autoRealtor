import { randomBytes } from "node:crypto";

export function newUnsubscribeToken(): string {
  return randomBytes(18).toString("hex");
}
