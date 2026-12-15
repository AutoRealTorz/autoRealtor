import type { Metadata } from "next";
import Link from "next/link";
import { bookShowing } from "@/app/actions/showings";
import { Flash } from "@/components/flash";
import { Container, Field, PageIntro, Panel, btnPrimary, inputClass } from "@/components/ui";
import { WhenFields } from "@/components/when-fields";
import { getSession } from "@/lib/auth";
import { ROLES, queryValue } from "@/lib/domain";
import { NEIGHBOURHOODS } from "@/lib/neighbourhoods";
import { halifaxDateInputValue, nextSharedShowingSlot } from "@/lib/time";

export const metadata: Metadata = { title: "Paste a listing" };

export default async function PasteListingPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const error = queryValue((await searchParams).error);
  const session = await getSession();
  const slot = nextSharedShowingSlot();

  return (
    <Container className="py-12">
      <PageIntro
        eyebrow="Your own address"
        title="Paste a listing the board does not have."
        lede="There is no live MLS feed in this version. Type an address, pick the neighbourhood, and the same matcher runs. Treat anything you type here as demo data."
      />
      <Panel className="mt-8 max-w-2xl">
        <Flash message={error} />
        {session?.role === ROLES.BUYER ? (
          <form action={bookShowing} className="mt-4 space-y-4">
            <input type="hidden" name="returnTo" value="/listings/paste" />
            <Field label="Street address">
              <input className={inputClass} name="address" required placeholder="42 Imaginary Street" />
            </Field>
            <Field label="Neighbourhood" hint="Matching uses this list, not a map.">
              <select className={inputClass} name="neighbourhood" required defaultValue="South End">
                {NEIGHBOURHOODS.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Asking price (CAD)">
              <input className={inputClass} name="price" inputMode="numeric" required placeholder="650000" />
            </Field>
            <Field label="Notes" hint="Optional. Stored on the showing, up to 500 characters.">
              <textarea className={inputClass} name="notes" rows={3} />
            </Field>
            <WhenFields date={slot.date} time={slot.time} minDate={halifaxDateInputValue(new Date())} />
            <button className={btnPrimary} type="submit">
              Match a realtor
            </button>
          </form>
        ) : (
          <p className="mt-4 text-sm leading-relaxed text-forest-900">
            Sign in as a buyer to paste an address.{" "}
            <Link className="font-semibold underline-offset-4 hover:underline" href="/login?next=/listings/paste">
              Sign in
            </Link>
          </p>
        )}
      </Panel>
    </Container>
  );
}
