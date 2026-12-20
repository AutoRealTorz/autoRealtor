import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { approveBrokerRebate, recordFintracStatus } from "@/app/actions/transactions";
import { Flash } from "@/components/flash";
import { Container, EmptyState, PageIntro, Panel, btnGhost, btnPrimary, inputClass } from "@/components/ui";
import { getSession } from "@/lib/auth";
import { complianceChecklist } from "@/lib/compliance";
import { PaginationLinks } from "@/components/pagination-links";
import { prisma } from "@/lib/db";
import { FINTRAC_LABEL, ROLES, homeForRole, queryValue } from "@/lib/domain";
import { parsePageParams } from "@/lib/pagination";

export const metadata: Metadata = { title: "Compliance queue" };

export default async function ComplianceQueuePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await getSession();
  if (!session) redirect("/login?next=/admin/compliance");
  if (session.role !== ROLES.ADMIN) redirect(homeForRole(session.role));
  const query = await searchParams;
  const page = parsePageParams(query);

  const [files, total] = await Promise.all([
    prisma.transactionFile.findMany({
      where: { status: "OPEN" },
      include: { buyer: true, realtor: { include: { user: true } } },
      orderBy: { updatedAt: "desc" },
      skip: page.skip,
      take: page.take,
    }),
    prisma.transactionFile.count({ where: { status: "OPEN" } }),
  ]);

  return (
    <Container className="py-12">
      <PageIntro
        eyebrow="Broker"
        title="Compliance review queue"
        lede="Every active transaction’s WWREI, BBA, rebate schedule, broker approval, and FINTRAC status. FINTRAC stores a vendor reference only."
      />
      <div className="mt-4">
        <Flash message={queryValue(query.error)} />
        {queryValue(query.approved) === "1" ? <Flash message="Broker rebate approval recorded." tone="ok" /> : null}
        {queryValue(query.fintrac) === "1" ? <Flash message="FINTRAC verification recorded." tone="ok" /> : null}
      </div>
      <div className="mt-8 grid gap-4">
        {files.length === 0 ? <EmptyState title="No active transaction files" body="Open purchase files that need broker review will appear here." /> : null}
        {files.map((file) => {
          const checklist = complianceChecklist(file);
          return (
            <Panel key={file.id}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-serif text-2xl text-forest-950">{file.addressLabel}</h2>
                  <p className="mt-1 text-sm text-muted">
                    {file.buyer.name}
                    {file.realtor ? ` · ${file.realtor.user.name}` : ""}
                  </p>
                </div>
                <Link className="text-sm font-semibold text-forest-800 underline-offset-4 hover:underline" href={`/buyer/transactions/${file.id}`}>
                  Open file
                </Link>
              </div>
              <ul className="mt-4 grid gap-1 text-sm sm:grid-cols-2">
                <li>{checklist.wwreiSigned ? "Done" : "Open"} · WWREI signed</li>
                <li>{checklist.bbaSigned ? "Done" : "Open"} · BBA signed</li>
                <li>{checklist.rebateScheduleSigned ? "Done" : "Open"} · Rebate schedule signed</li>
                <li>{checklist.brokerRebateApproved ? "Done" : "Open"} · Broker rebate approval</li>
                <li>
                  {checklist.fintracVerified ? "Done" : "Open"} · FINTRAC {FINTRAC_LABEL[file.fintracStatus] ?? file.fintracStatus}
                  {file.fintracVendorRef ? ` · ${file.fintracVendorRef}` : ""}
                </li>
              </ul>
              <div className="mt-4 flex flex-wrap gap-2">
                {!file.brokerRebateApprovedAt && file.bbaSignedAt && file.rebateSignedAt ? (
                  <form action={approveBrokerRebate} className="flex flex-wrap gap-2">
                    <input type="hidden" name="fileId" value={file.id} />
                    <input className={inputClass} name="note" placeholder="Approval note" />
                    <button className={btnPrimary} type="submit">
                      Approve rebate
                    </button>
                  </form>
                ) : null}
                {!file.brokerRebateApprovedAt && (!file.bbaSignedAt || !file.rebateSignedAt) ? (
                  <p className="text-sm text-muted">Broker approval waits until the BBA and written rebate schedule are signed.</p>
                ) : null}
                {file.fintracStatus !== "VERIFIED" ? (
                  <form action={recordFintracStatus}>
                    <input type="hidden" name="fileId" value={file.id} />
                    <button className={btnGhost} type="submit">
                      Record FINTRAC vendor check
                    </button>
                  </form>
                ) : null}
              </div>
            </Panel>
          );
        })}
      </div>
      <PaginationLinks page={page.page} pageSize={page.pageSize} total={total} path="/admin/compliance" />
    </Container>
  );
}
