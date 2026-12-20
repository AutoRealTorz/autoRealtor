"use client";

import { useState } from "react";
import { DeedTransferEstimator } from "@/components/deed-transfer-estimator";
import { MortgageCashbackCalculator } from "@/components/mortgage-cashback-calculator";
import { Panel } from "@/components/ui";
import { DEFAULT_BUY_SIDE_COMMISSION_PERCENT } from "@/lib/cashback";
import { estimateDeedTransferClosing } from "@/lib/deed-transfer";

export function ListingBuyerTools({
  price,
  taxesAnnual,
  condoFees,
  municipality,
  city,
  assessmentValue,
}: {
  price: number;
  taxesAnnual: number;
  condoFees: number | null;
  municipality: string;
  city: string;
  assessmentValue: number;
}) {
  const [commissionRate, setCommissionRate] = useState(DEFAULT_BUY_SIDE_COMMISSION_PERCENT);
  const safeRate = Number.isFinite(commissionRate) ? commissionRate : DEFAULT_BUY_SIDE_COMMISSION_PERCENT;
  const closing = estimateDeedTransferClosing({ price, municipality, city, buySideRatePercent: safeRate });

  return (
    <div className="space-y-5">
      <Panel>
        <h2 className="font-serif text-2xl text-forest-950">Mortgage and Gondova cashback</h2>
        <div className="mt-4">
          <MortgageCashbackCalculator
            price={price}
            taxesAnnual={taxesAnnual}
            condoFees={condoFees}
            commissionRate={safeRate}
            onCommissionRateChange={setCommissionRate}
            closingCosts={closing.closingCosts}
          />
        </div>
      </Panel>
      <Panel>
        <h2 className="font-serif text-2xl text-forest-950">Nova Scotia deed transfer tax</h2>
        <div className="mt-4">
          <DeedTransferEstimator
            price={price}
            municipality={municipality}
            city={city}
            assessmentValue={assessmentValue}
            commissionRate={safeRate}
          />
        </div>
      </Panel>
    </div>
  );
}
