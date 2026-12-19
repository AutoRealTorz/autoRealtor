"use client";

import { useEffect, useState } from "react";
import { FavoriteButton } from "@/components/favorite-button";

export function ListingFavorite({ listingId }: { listingId: string }) {
  const [signedIn, setSignedIn] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetch("/api/favorites", { cache: "no-store" })
      .then((response) => response.json())
      .then((body: { signedIn: boolean; ids: string[] }) => {
        setSignedIn(body.signedIn);
        setSaved(body.ids.includes(listingId));
      })
      .catch(() => {
        setSignedIn(false);
        setSaved(false);
      });
  }, [listingId]);

  return <FavoriteButton key={`${signedIn}-${saved}`} listingId={listingId} initialSaved={saved} signedIn={signedIn} />;
}
