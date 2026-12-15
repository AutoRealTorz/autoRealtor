import type { Metadata } from "next";
import { ListingCard } from "@/components/listing-card";
import { Container, PageIntro, btnGhost, inputClass } from "@/components/ui";
import { CASHBACK_DISCLAIMER } from "@/lib/copy";
import { prisma } from "@/lib/db";
import { queryValue } from "@/lib/domain";
import { NEIGHBOURHOODS, isNeighbourhood } from "@/lib/neighbourhoods";

export const metadata: Metadata = { title: "Sample homes" };

export default async function ListingsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const selected = queryValue((await searchParams).neighbourhood);
  const neighbourhood = isNeighbourhood(selected) ? selected : "";
  const listings = await prisma.listing.findMany({
    where: neighbourhood ? { neighbourhood } : undefined,
    orderBy: [{ neighbourhood: "asc" }, { price: "desc" }],
  });

  return (
    <Container className="py-12">
      <PageIntro
        eyebrow="Halifax samples"
        title="Ten homes that were never listed."
        lede="Every address, price, and MLS-style number on this board is invented. Use one to book a showing and watch the matcher pick a realtor."
      />
      <form className="mt-8 flex flex-wrap items-end gap-3" method="get">
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-forest-900">Neighbourhood</span>
          <select className={inputClass} name="neighbourhood" defaultValue={neighbourhood}>
            <option value="">All neighbourhoods</option>
            {NEIGHBOURHOODS.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <button className={btnGhost} type="submit">
          Filter
        </button>
      </form>
      <div className="mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {listings.map((listing) => (
          <ListingCard key={listing.id} listing={listing} />
        ))}
      </div>
      {listings.length === 0 ? <p className="mt-8 text-sm text-muted">No sample homes in that neighbourhood.</p> : null}
      <p className="mt-8 max-w-3xl text-sm leading-relaxed text-muted">{CASHBACK_DISCLAIMER}</p>
    </Container>
  );
}
