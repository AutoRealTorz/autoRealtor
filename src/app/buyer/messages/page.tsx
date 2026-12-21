import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Container, EmptyState, PageIntro, Panel } from "@/components/ui";
import { PaginationLinks } from "@/components/pagination-links";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { ROLES, homeForRole } from "@/lib/domain";
import { MESSAGE_PAGE_SIZE, parsePageParams } from "@/lib/pagination";

export const metadata: Metadata = { title: "Messages" };

export default async function BuyerMessagesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await getSession();
  if (!session) redirect("/login?next=/buyer/messages");
  if (session.role !== ROLES.BUYER) redirect(homeForRole(session.role));
  const page = parsePageParams(await searchParams, { pageSize: MESSAGE_PAGE_SIZE });

  const [messages, total] = await Promise.all([
    prisma.message.findMany({
      where: { userId: session.userId },
      orderBy: { createdAt: "desc" },
      skip: page.skip,
      take: page.take,
    }),
    prisma.message.count({ where: { userId: session.userId } }),
  ]);

  await prisma.message.updateMany({
    where: { userId: session.userId, readAt: null, channel: "IN_APP" },
    data: { readAt: new Date() },
  });

  return (
    <Container className="py-12">
      <PageIntro
        eyebrow="Notification centre"
        title="Messages and auto-replies"
        lede="Confirmations are stored here and also recorded as demo email and SMS deliveries. No live provider keys are required."
      />
      <div className="mt-8 grid gap-4">
        {messages.length === 0 ? (
          <EmptyState
            title="No messages yet"
            body="Showing confirmations and demo email or SMS deliveries will land here."
            action={
              <Link className="inline-flex min-h-11 items-center rounded-full bg-forest-700 px-5 py-2.5 text-sm font-semibold text-cream" href="/listings">
                Search homes
              </Link>
            }
          />
        ) : null}
        {messages.map((message) => (
          <Panel key={message.id}>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-gold-700">
              {humanizeToken(message.channel)} · {humanizeToken(message.status)}
            </p>
            <h2 className="mt-2 font-serif text-2xl text-forest-950">{message.subject}</h2>
            <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-forest-900">{message.body}</p>
            {message.showingId ? (
              <Link className="mt-4 inline-flex text-sm font-semibold text-forest-800 underline-offset-4 hover:underline" href={`/showings/${message.showingId}`}>
                Open showing
              </Link>
            ) : null}
          </Panel>
        ))}
      </div>
      <PaginationLinks page={page.page} pageSize={page.pageSize} total={total} path="/buyer/messages" />
    </Container>
  );
}

function humanizeToken(value: string) {
  return value
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}
