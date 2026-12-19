import type { Metadata } from "next";
import { CashbackCalculator } from "@/components/cashback-calculator";
import { Container, PageIntro, Panel } from "@/components/ui";

export const metadata: Metadata = { title: "Cashback estimate" };
export const revalidate = 300;

export default function CashbackPage() {
  return (
    <Container className="py-12">
      <PageIntro
        eyebrow="Estimate only"
        title="Half the buy-side commission."
        lede="The calculator multiplies the price by the buy-side rate, then by 50%. The rate starts at 2.5% and you can change it. Nothing here is an offer, a rebate approval, or legal advice."
      />
      <Panel className="mt-8 max-w-2xl">
        <CashbackCalculator initialPrice={689000} />
      </Panel>
    </Container>
  );
}
