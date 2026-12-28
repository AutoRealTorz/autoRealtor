import Link from "next/link";
import {
  approveBrokerRebate,
  closeTransactionFile,
  recordFintracStatus,
  requestPartnerReferral,
  signTransactionDocument,
  toggleCondition,
  updateOfferTracker,
  updateReferralStatus,
  uploadTransactionDocument,
} from "@/app/actions/transactions";
import { Flash } from "@/components/flash";
import { StatusPill } from "@/components/status-pill";
import { Field, Panel, btnGhost, btnPrimary, inputClass } from "@/components/ui";
import { CASHBACK_SHARE_PERCENT, DEFAULT_BUY_SIDE_COMMISSION_PERCENT } from "@/lib/cashback";
import {
  BBA_PREVIEW_TEXT,
  PARTNER_REFERRAL_CONSENT_TEXT,
  REBATE_SCHEDULE_TERMS,
  WWREI_ACCEPTANCE_TEXT,
  complianceChecklist,
  countdownLabel,
  type RebateSchedule,
} from "@/lib/compliance";
import { CASHBACK_VERIFY_NOTE } from "@/lib/copy";
import { FINTRAC_LABEL, REFERRAL_LABEL, ROLES } from "@/lib/domain";
import { formatCad } from "@/lib/format";
import { PARTNER_KIND_LABEL, publicPartnerFirm } from "@/lib/partners";
import { documentVaultSummary } from "@/lib/storage/adapter";
import { formatHalifax } from "@/lib/time";

type WorkspaceFile = {
  id: string;
  addressLabel: string;
  status: string;
  wwreiAcknowledgedAt: Date | null;
  wwreiSignedName: string | null;
  bbaSignedAt: Date | null;
  bbaSignedName: string | null;
  rebateScheduleJson: string;
  rebateSignedAt: Date | null;
  brokerRebateApprovedAt: Date | null;
  brokerRebateApprovedBy: string | null;
  brokerRebateNote: string | null;
  fintracStatus: string;
  fintracVendorRef: string | null;
  fintracVerifiedAt: Date | null;
  offerPrice: number | null;
  depositAmount: number | null;
  closingDate: Date | null;
  buyer: { name: string };
  realtor: { user: { name: string }; brokerage: string } | null;
  conditions: { id: string; kind: string; label: string; dueAt: Date | null; completedAt: Date | null }[];
  documents: {
    id: string;
    name: string;
    kind: string;
    sizeBytes: number;
    createdAt: Date;
    audits: { id: string; action: string; createdAt: Date }[];
  }[];
  referrals: {
    id: string;
    status: string;
    consentedAt: Date;
    partner: { firm: string; kind: string; name: string };
  }[];
  signatures: { id: string; kind: string; signedName: string; signedAt: Date }[];
};

export function TransactionWorkspace({
  file,
  role,
  partners,
  error,
  notice,
}: {
  file: WorkspaceFile;
  role: string;
  partners: { id: string; kind: string; name: string; firm: string; city: string; summary: string }[];
  error?: string;
  notice?: string;
}) {
  const schedule = parseSchedule(file.rebateScheduleJson);
  const checklist = complianceChecklist(file);
  const isBuyer = role === ROLES.BUYER;
  const isAdmin = role === ROLES.ADMIN;
  const now = new Date();

  return (
    <div className="space-y-8">
      <Flash message={error} />
      {notice ? <Flash message={notice} tone="ok" /> : null}

      <Panel>
        <h2 className="font-serif text-3xl text-forest-950">Compliance snapshot</h2>
        <ul className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
          <CheckItem ok={checklist.wwreiSigned} label="WWREI signed" />
          <CheckItem ok={checklist.bbaSigned} label="BBA signed" />
          <CheckItem ok={checklist.rebateScheduleSigned} label="Written rebate schedule signed" />
          <CheckItem ok={checklist.brokerRebateApproved} label="Broker rebate approval" />
          <CheckItem ok={checklist.fintracVerified} label="FINTRAC ID verification" />
        </ul>
        <p className="mt-3 text-xs text-muted">
          FINTRAC tracking stores verification status and a vendor reference only. Raw government ID numbers and images are never stored.
        </p>
        {!isBuyer && file.status !== "CLOSED" ? (
          <form action={closeTransactionFile} className="mt-4">
            <input type="hidden" name="fileId" value={file.id} />
            <button className={btnGhost} type="submit">
              Close transaction file
            </button>
          </form>
        ) : null}
        {file.status === "CLOSED" ? <p className="mt-3 text-sm text-forest-800">This transaction file is closed.</p> : null}
      </Panel>

      <Panel>
        <h2 className="font-serif text-3xl text-forest-950">WWREI, BBA, and rebate schedule</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Demo e-sign records a typed name and timestamp. The written rebate schedule is attached before the BBA is treated as complete.
        </p>
        <div className="mt-4 space-y-4">
          <AgreementBlock
            title="Working With the Real Estate Industry"
            text={WWREI_ACCEPTANCE_TEXT}
            signedAt={file.wwreiAcknowledgedAt}
            signedName={file.wwreiSignedName}
            kind="WWREI"
            fileId={file.id}
            canSign={isBuyer}
          />
          <AgreementBlock
            title="Buyer Brokerage Agreement preview"
            text={BBA_PREVIEW_TEXT}
            signedAt={file.bbaSignedAt}
            signedName={file.bbaSignedName}
            kind="BBA"
            fileId={file.id}
            canSign={isBuyer}
          />
          <div className="rounded-2xl border border-forest-900/10 p-4">
            <h3 className="font-semibold text-forest-950">Written commission rebate schedule</h3>
            <p className="mt-2 text-sm text-forest-900">
              List price {formatCad(schedule.listPrice)} · buy-side {schedule.buySideRatePercent}% · buyer share{" "}
              {schedule.buyerSharePercent}% · estimated rebate {formatCad(schedule.estimatedRebate)}
            </p>
            <p className="mt-2 text-sm leading-relaxed text-muted">{CASHBACK_VERIFY_NOTE}</p>
            <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-forest-900">
              {REBATE_SCHEDULE_TERMS.map((term) => (
                <li key={term}>{term}</li>
              ))}
            </ul>
            <p className="mt-3 text-sm font-medium text-forest-950">
              Nova Scotia disclosure: rebates over $500 are paid by the brokerage, not the salesperson.
            </p>
            {file.rebateSignedAt ? (
              <p className="mt-2 text-sm text-forest-800">Signed {formatHalifax(file.rebateSignedAt)}</p>
            ) : isBuyer ? (
              <SignForm fileId={file.id} kind="REBATE_SCHEDULE" />
            ) : (
              <p className="mt-2 text-sm text-muted">Waiting on the buyer’s demo signature.</p>
            )}
            <p className="mt-2 text-sm text-forest-800">
              Broker approval:{" "}
              {file.brokerRebateApprovedAt
                ? `${file.brokerRebateApprovedBy} · ${formatHalifax(file.brokerRebateApprovedAt)}`
                : "Pending"}
            </p>
            {file.brokerRebateNote ? <p className="mt-1 text-sm text-muted">{file.brokerRebateNote}</p> : null}
            {isAdmin && !file.brokerRebateApprovedAt && file.bbaSignedAt && file.rebateSignedAt ? (
              <form action={approveBrokerRebate} className="mt-3 space-y-2">
                <input type="hidden" name="fileId" value={file.id} />
                <input className={inputClass} name="note" placeholder="Broker approval note" />
                <button className={btnPrimary} type="submit">
                  Record written broker approval
                </button>
              </form>
            ) : null}
            {isAdmin && !file.brokerRebateApprovedAt && (!file.bbaSignedAt || !file.rebateSignedAt) ? (
              <p className="mt-2 text-sm text-muted">Broker approval waits until the BBA and written rebate schedule are signed.</p>
            ) : null}
          </div>
        </div>
        {file.signatures.length > 0 ? (
          <ol className="mt-4 space-y-2 text-sm text-forest-800">
            {file.signatures.map((event) => (
              <li key={event.id}>
                {event.kind} · {event.signedName} · {formatHalifax(event.signedAt)}
              </li>
            ))}
          </ol>
        ) : null}
      </Panel>

      <Panel>
        <h2 className="font-serif text-3xl text-forest-950">Offer and condition tracker</h2>
        <form action={updateOfferTracker} className="mt-4 grid gap-3 sm:grid-cols-3">
          <input type="hidden" name="fileId" value={file.id} />
          <Field label="Offer price">
            <input className={inputClass} name="offerPrice" defaultValue={file.offerPrice ?? ""} />
          </Field>
          <Field label="Deposit">
            <input className={inputClass} name="depositAmount" defaultValue={file.depositAmount ?? ""} />
          </Field>
          <Field label="Closing date">
            <input
              className={inputClass}
              type="date"
              name="closingDate"
              defaultValue={file.closingDate ? file.closingDate.toISOString().slice(0, 10) : ""}
            />
          </Field>
          <button className={btnGhost} type="submit">
            Save offer details
          </button>
        </form>
        <ul className="mt-6 space-y-3">
          {file.conditions.map((condition) => (
            <li key={condition.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-forest-900/10 px-4 py-3">
              <div>
                <p className="font-semibold text-forest-950">{condition.label}</p>
                <p className="text-sm text-muted">
                  {condition.completedAt
                    ? `Complete · ${formatHalifax(condition.completedAt)}`
                    : condition.dueAt
                      ? `${formatHalifax(condition.dueAt)} · ${countdownLabel(condition.dueAt, now)}`
                      : "No due date"}
                </p>
              </div>
              <form action={toggleCondition}>
                <input type="hidden" name="conditionId" value={condition.id} />
                <button className={btnGhost} type="submit">
                  {condition.completedAt ? "Mark open" : "Mark complete"}
                </button>
              </form>
            </li>
          ))}
        </ul>
      </Panel>

      <Panel>
        <h2 className="font-serif text-3xl text-forest-950">Document vault</h2>
        <p className="mt-2 text-sm text-muted">{documentVaultSummary()}</p>
        <form action={uploadTransactionDocument} className="mt-4 flex flex-wrap items-end gap-3">
          <input type="hidden" name="fileId" value={file.id} />
          <Field label="Kind">
            <select className={inputClass} name="kind" defaultValue="OTHER">
              <option value="WWREI">WWREI</option>
              <option value="BBA">BBA</option>
              <option value="REBATE">Rebate schedule</option>
              <option value="OFFER">Offer</option>
              <option value="INSPECTION">Inspection</option>
              <option value="OTHER">Other</option>
            </select>
          </Field>
          <Field label="File">
            <input className={inputClass} type="file" name="document" required />
          </Field>
          <button className={btnPrimary} type="submit">
            Attach document
          </button>
        </form>
        <ul className="mt-4 space-y-3">
          {file.documents.length === 0 ? <li className="text-sm text-muted">No documents yet.</li> : null}
          {file.documents.map((document) => (
            <li key={document.id} className="rounded-2xl border border-forest-900/10 px-4 py-3">
              <Link className="font-semibold text-forest-800 underline-offset-4 hover:underline" href={`/documents/${document.id}`}>
                {document.name}
              </Link>
              <p className="text-sm text-muted">
                {document.kind} · {document.sizeBytes} bytes · {document.audits.length} audit{" "}
                {document.audits.length === 1 ? "entry" : "entries"}
              </p>
            </li>
          ))}
        </ul>
      </Panel>

      <Panel>
        <h2 className="font-serif text-3xl text-forest-950">Consented partner referrals</h2>
        <p className="mt-2 text-sm text-muted">
          Request a referral by category. Gondova does not list fictional firms. A referral needs explicit buyer consent.
        </p>
        {isBuyer ? (
          <form action={requestPartnerReferral} className="mt-4 space-y-3">
            <input type="hidden" name="fileId" value={file.id} />
            <Field label="Partner">
              <select className={inputClass} name="partnerId" required>
                {partners.map((partner) => (
                  <option key={partner.id} value={partner.id}>
                    {PARTNER_KIND_LABEL[partner.kind] ?? partner.kind} · {publicPartnerFirm(partner)}
                  </option>
                ))}
              </select>
            </Field>
            <label className="flex items-start gap-2 text-sm leading-relaxed text-forest-900">
              <input className="mt-1" type="checkbox" name="partnerConsent" />
              <span>{PARTNER_REFERRAL_CONSENT_TEXT}</span>
            </label>
            <button className={btnPrimary} type="submit">
              Request referral
            </button>
          </form>
        ) : null}
        <ul className="mt-4 space-y-3">
          {file.referrals.map((referral) => (
            <li key={referral.id} className="rounded-2xl border border-forest-900/10 px-4 py-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-semibold text-forest-950">
                    {PARTNER_KIND_LABEL[referral.partner.kind] ?? referral.partner.firm}
                  </p>
                  <p className="text-sm text-muted">
                    {publicPartnerFirm(referral.partner)} · consented {formatHalifax(referral.consentedAt)}
                  </p>
                </div>
                <StatusPill status={referral.status} label={REFERRAL_LABEL[referral.status] ?? referral.status} />
              </div>
              <form action={updateReferralStatus} className="mt-3 flex flex-wrap gap-2">
                <input type="hidden" name="referralId" value={referral.id} />
                <select className={inputClass} name="status" defaultValue={referral.status}>
                  {Object.keys(REFERRAL_LABEL).map((status) => (
                    <option key={status} value={status}>
                      {REFERRAL_LABEL[status]}
                    </option>
                  ))}
                </select>
                <button className={btnGhost} type="submit">
                  Update status
                </button>
              </form>
            </li>
          ))}
        </ul>
      </Panel>

      <Panel>
        <h2 className="font-serif text-3xl text-forest-950">FINTRAC verification</h2>
        <p className="mt-2 text-sm text-forest-900">
          Status: {FINTRAC_LABEL[file.fintracStatus] ?? file.fintracStatus}
          {file.fintracVendorRef ? ` · vendor ref ${file.fintracVendorRef}` : ""}
        </p>
        {file.fintracVerifiedAt ? <p className="mt-1 text-sm text-muted">Recorded {formatHalifax(file.fintracVerifiedAt)}</p> : null}
        {role !== ROLES.BUYER ? (
          <form action={recordFintracStatus} className="mt-4">
            <input type="hidden" name="fileId" value={file.id} />
            <button className={btnPrimary} type="submit">
              Record demo vendor verification
            </button>
          </form>
        ) : (
          <p className="mt-2 text-sm text-muted">Your agent or broker records verification. This portal never asks for ID images.</p>
        )}
      </Panel>
    </div>
  );
}

function CheckItem({ ok, label }: { ok: boolean; label: string }) {
  return (
    <li className={ok ? "text-forest-800" : "text-muted"}>
      {ok ? "Done" : "Open"} · {label}
    </li>
  );
}

function AgreementBlock({
  title,
  text,
  signedAt,
  signedName,
  kind,
  fileId,
  canSign,
}: {
  title: string;
  text: string;
  signedAt: Date | null;
  signedName: string | null;
  kind: string;
  fileId: string;
  canSign: boolean;
}) {
  return (
    <div className="rounded-2xl border border-forest-900/10 p-4">
      <h3 className="font-semibold text-forest-950">{title}</h3>
      <p className="mt-2 text-sm leading-relaxed text-forest-900">{text}</p>
      {signedAt ? (
        <p className="mt-2 text-sm text-forest-800">
          Signed by {signedName} · {formatHalifax(signedAt)}
        </p>
      ) : canSign ? (
        <SignForm fileId={fileId} kind={kind} />
      ) : (
        <p className="mt-2 text-sm text-muted">Waiting on the buyer’s demo signature.</p>
      )}
    </div>
  );
}

function SignForm({ fileId, kind }: { fileId: string; kind: string }) {
  return (
    <form action={signTransactionDocument} className="mt-3 flex flex-wrap items-end gap-2">
      <input type="hidden" name="fileId" value={fileId} />
      <input type="hidden" name="kind" value={kind} />
      <Field label="Type your full name">
        <input className={inputClass} name="signedName" required />
      </Field>
      <button className={btnPrimary} type="submit">
        Record demo signature
      </button>
    </form>
  );
}

function parseSchedule(raw: string): RebateSchedule {
  try {
    return JSON.parse(raw) as RebateSchedule;
  } catch {
    return {
      listPrice: 0,
      buySideRatePercent: DEFAULT_BUY_SIDE_COMMISSION_PERCENT,
      buyerSharePercent: CASHBACK_SHARE_PERCENT,
      estimatedRebate: 0,
      paidByBrokerageIfOver500: true,
      terms: [...REBATE_SCHEDULE_TERMS],
    };
  }
}
