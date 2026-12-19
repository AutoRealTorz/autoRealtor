"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { ROLES } from "@/lib/domain";

export async function toggleFavorite(listingId: string): Promise<{ saved: boolean; signedIn: boolean }> {
  const session = await getSession();
  if (!session || session.role !== ROLES.BUYER) {
    return { saved: false, signedIn: false };
  }
  const listing = await prisma.listing.findUnique({ where: { id: listingId } });
  if (!listing) return { saved: false, signedIn: true };

  const existing = await prisma.favorite.findUnique({
    where: { userId_listingId: { userId: session.userId, listingId } },
  });
  if (existing) {
    await prisma.favorite.delete({ where: { id: existing.id } });
    revalidatePath("/listings");
    revalidatePath("/buyer");
    revalidatePath("/buyer/saved");
    return { saved: false, signedIn: true };
  }
  await prisma.favorite.create({ data: { userId: session.userId, listingId } });
  revalidatePath("/listings");
  revalidatePath("/buyer");
  revalidatePath("/buyer/saved");
  return { saved: true, signedIn: true };
}

export async function favoriteIdsForSession(): Promise<string[]> {
  const session = await getSession();
  if (!session || session.role !== ROLES.BUYER) return [];
  const rows = await prisma.favorite.findMany({
    where: { userId: session.userId },
    select: { listingId: true },
    take: 200,
  });
  return rows.map((row) => row.listingId);
}
