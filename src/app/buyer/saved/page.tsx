import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ListingCard } from "@/components/listing-card";
import { Container, PageIntro } from "@/components/ui";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { ROLES, homeForRole } from "@/lib/domain";
import { toSummary } from "@/lib/listings/parse";

export const metadata: Metadata = { title: "Saved homes" };

export default async function SavedHomesPage() {
  const session = await getSession();
  if (!session) redirect("/login?next=/buyer/saved");
  if (session.role !== ROLES.BUYER) redirect(homeForRole(session.role));

  const favorites = await prisma.favorite.findMany({
    where: { userId: session.userId },
    include: { listing: true },
    orderBy: { createdAt: "desc" },
  });

  return (
    <Container className="py-12">
      <PageIntro eyebrow="Buyer" title="Saved homes" lede="Homes you saved from search or a listing page." />
      <div className="mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {favorites.map((favorite) => (
          <ListingCard key={favorite.id} listing={toSummary(favorite.listing)} saved signedIn />
        ))}
      </div>
      {favorites.length === 0 ? <p className="mt-8 text-sm text-muted">No saved homes yet.</p> : null}
    </Container>
  );
}
