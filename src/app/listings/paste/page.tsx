import type { Metadata } from "next";
import { Suspense } from "react";
import { ShowingRequestForm } from "@/components/showing-request-form";
import { Container, Field, PageIntro, Panel, inputClass } from "@/components/ui";
import { NEIGHBOURHOODS } from "@/lib/neighbourhoods";
import { pageMetadata } from "@/lib/seo";
import { halifaxDateInputValue, nextSharedShowingSlot } from "@/lib/time";

export const metadata: Metadata = pageMetadata({
  title: "Paste a listing",
  description:
    "Paste a Nova Scotia address on Gondova and request a showing with Milan Gonda of Keller Williams Select Realty.",
  path: "/listings/paste",
});
export const revalidate = 60;

export default function PasteListingPage() {
  const slot = nextSharedShowingSlot();
  const minDate = halifaxDateInputValue(new Date());
  return (
    <Container className="py-8 lg:py-12">
      <div className="mx-auto max-w-2xl">
      <PageIntro
        eyebrow="Your own address"
        title="Paste a listing the board does not have."
        lede="There is no live listing feed in this version. Type an address, pick the neighbourhood, and the same matcher runs. Treat anything you type here as demo data."
      />
      <Panel className="mt-8">
        <Suspense fallback={<p className="text-sm text-muted">Loading showing form…</p>}>
          <ShowingRequestForm
            returnTo="/listings/paste"
            defaultDate={slot.date}
            defaultTime={slot.time}
            minDate={minDate}
          >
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
          </ShowingRequestForm>
        </Suspense>
      </Panel>
      </div>
    </Container>
  );
}
