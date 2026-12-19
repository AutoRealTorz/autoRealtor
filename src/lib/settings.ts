import { prisma } from "@/lib/db";
import { DEFAULT_OFFER_TIMEOUT_MINUTES, OFFER_TIMEOUT_SETTING_KEY, parseTimeoutMinutes } from "@/lib/timeouts";

export async function getOfferTimeoutMinutes(): Promise<number> {
  const row = await prisma.appSetting.findUnique({ where: { key: OFFER_TIMEOUT_SETTING_KEY } });
  return parseTimeoutMinutes(row?.value ?? DEFAULT_OFFER_TIMEOUT_MINUTES);
}

export async function setOfferTimeoutMinutes(minutes: number): Promise<number> {
  const value = String(parseTimeoutMinutes(minutes));
  await prisma.appSetting.upsert({
    where: { key: OFFER_TIMEOUT_SETTING_KEY },
    create: { key: OFFER_TIMEOUT_SETTING_KEY, value },
    update: { value },
  });
  return Number(value);
}
