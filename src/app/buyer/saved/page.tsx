import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ListingCard } from "@/components/listing-card";
import { Container, EmptyState, PageIntro, btnPrimary } from "@/components/ui";
import { PaginationLinks } from "@/components/pagination-links";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { ROLES, homeForRole } from "@/lib/domain";
import { toSummary } from "@/lib/listings/parse";
import { parsePageParams } from "@/lib/pagination";

export const metadata: Metadata = { title: "Saved homes" };

export default async function SavedHomesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await getSession();
  if (!session) redirect("/login?next=/buyer/saved");
  if (session.role !== ROLES.BUYER) redirect(homeForRole(session.role));
  const page = parsePageParams(await searchParams);

  const [favorites, total] = await Promise.all([
    prisma.favorite.findMany({
      where: { userId: session.userId },
      include: { listing: true },
      orderBy: { createdAt: "desc" },
      skip: page.skip,
      take: page.take,
    }),
    prisma.favorite.count({ where: { userId: session.userId } }),
  ]);

  return (
    <Container className="py-8 lg:py-12">
      <PageIntro eyebrow="Buyer" title="Saved homes" lede="Homes you saved from search or a listing page." />
      <div className="mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {favorites.map((favorite) => (
          <ListingCard key={favorite.id} listing={toSummary(favorite.listing)} saved signedIn priority={false} />
        ))}
      </div>
      {favorites.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            title="No saved homes yet"
            body="Save a sample home from search or a listing page and it will appear here."
            action={
              <Link className={btnPrimary} href="/listings">
                Search homes
              </Link>
            }
          />
        </div>
      ) : null}
      <PaginationLinks page={page.page} pageSize={page.pageSize} total={total} path="/buyer/saved" />
    </Container>
  );
}
