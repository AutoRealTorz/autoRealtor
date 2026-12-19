import { ROLES, type Role } from "@/lib/domain";

export type TimeoutActor = {
  userId: string;
  role: Role;
  realtorProfileId?: string | null;
};

export type TimeoutShowing = {
  buyerId: string;
  realtorId: string | null;
};

export function canSimulateOfferTimeout(actor: TimeoutActor, showing: TimeoutShowing): boolean {
  if (actor.role === ROLES.ADMIN) return true;
  if (actor.role === ROLES.BUYER && showing.buyerId === actor.userId) return true;
  if (actor.role === ROLES.REALTOR && actor.realtorProfileId && showing.realtorId === actor.realtorProfileId) {
    return true;
  }
  return false;
}

export function timeoutForceAllowed(actor: TimeoutActor): boolean {
  return actor.role === ROLES.ADMIN;
}
