import { ROLES, type Role } from "@/lib/domain";

export type AccessActor = {
  userId: string;
  role: Role;
  realtorProfileId?: string | null;
};

export function canAccessShowing(
  actor: AccessActor,
  showing: { buyerId: string; realtorId: string | null },
): boolean {
  if (actor.role === ROLES.ADMIN) return true;
  if (actor.role === ROLES.BUYER && showing.buyerId === actor.userId) return true;
  if (actor.role === ROLES.REALTOR && actor.realtorProfileId && showing.realtorId === actor.realtorProfileId) {
    return true;
  }
  return false;
}

export function canAccessTransactionFile(
  actor: AccessActor,
  file: { buyerId: string; realtorId: string | null },
): boolean {
  if (actor.role === ROLES.ADMIN) return true;
  if (actor.role === ROLES.BUYER && file.buyerId === actor.userId) return true;
  if (actor.role === ROLES.REALTOR && actor.realtorProfileId && file.realtorId === actor.realtorProfileId) {
    return true;
  }
  return false;
}

export function canAccessBuyerRecord(actor: AccessActor, ownerId: string): boolean {
  return actor.role === ROLES.BUYER && actor.userId === ownerId;
}
