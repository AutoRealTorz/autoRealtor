import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { TransactionWorkspace } from "@/components/transaction-workspace";
import { Container } from "@/components/ui";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { ROLES, homeForRole, queryValue } from "@/lib/domain";
import { loadTransactionWorkspace } from "@/lib/transaction-load";

export const metadata: Metadata = { title: "Transaction file" };

export default async function BuyerTransactionPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await getSession();
  if (!session) redirect("/login?next=/buyer");
  if (session.role !== ROLES.BUYER && session.role !== ROLES.ADMIN) redirect(homeForRole(session.role));
  const { id } = await params;
  const query = await searchParams;
  const file = await loadTransactionWorkspace(id);
  if (!file || (session.role === ROLES.BUYER && file.buyerId !== session.userId)) notFound();
  const partners = await prisma.partner.findMany({ where: { active: true }, orderBy: { kind: "asc" }, take: 50 });

  return (
    <Container className="py-8 lg:py-12">
      <Link className="text-sm font-semibold text-forest-800 underline-offset-4 hover:underline" href="/buyer">
        My file
      </Link>
      <p className="mt-6 text-xs font-semibold uppercase tracking-[0.18em] text-gold-700">Transaction file</p>
      <h1 className="mt-2 font-serif text-4xl tracking-tight text-forest-950">{file.addressLabel}</h1>
      <p className="mt-2 text-sm text-muted">
        {file.realtor ? `With ${file.realtor.user.name}, ${file.realtor.brokerage}` : "No realtor on this file"}
      </p>
      <div className="mt-8">
        <TransactionWorkspace
          file={file}
          role={session.role}
          partners={partners}
          error={queryValue(query.error)}
          notice={queryValue(query.signed) === "1" ? "Demo signature recorded." : queryValue(query.referred) === "1" ? "Referral requested with consent." : undefined}
        />
      </div>
    </Container>
  );
}
