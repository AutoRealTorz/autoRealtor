"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { logout } from "@/app/actions/auth";
import { ROLE_LABEL } from "@/lib/domain";
import { useSessionView } from "@/lib/use-session-view";

function NavLink({ href, children }: { href: string; children: string }) {
  const pathname = usePathname();
  const active =
    href === "/listings"
      ? pathname === "/listings" || (pathname.startsWith("/listings/") && !pathname.startsWith("/listings/paste"))
      : pathname === href || pathname.startsWith(`${href}/`);
  return (
    <Link
      className={`inline-flex min-h-11 items-center border-b-2 text-sm ${
        active ? "border-gold-400 text-cream" : "border-transparent text-gold-200 hover:text-cream"
      }`}
      href={href}
    >
      {children}
    </Link>
  );
}

export function SessionNav() {
  const session = useSessionView();

  return (
    <>
      <nav
        className="flex min-w-0 flex-1 flex-nowrap items-center gap-x-2.5 gap-y-1 text-sm text-gold-200 xl:flex-wrap xl:gap-x-4"
        aria-label="Primary"
        data-session-nav
        data-session-signed-in={session ? "true" : undefined}
      >
        <NavLink href="/listings">Search</NavLink>
        <NavLink href="/listings/paste">Paste a listing</NavLink>
        <NavLink href="/cashback">Cashback</NavLink>
        <NavLink href="/buyers">Buyers</NavLink>
        {session?.role === "BUYER" ? (
          <>
            <NavLink href="/buyer">My file</NavLink>
            <NavLink href="/buyer/saved">Saved</NavLink>
            <NavLink href="/buyer/searches">Searches</NavLink>
            <NavLink href="/buyer/consent">Consent</NavLink>
            <NavLink href="/buyer/messages">Messages</NavLink>
          </>
        ) : null}
        {session?.role === "REALTOR" ? (
          <>
            <NavLink href="/agent">Dispatch</NavLink>
            <NavLink href="/agent/profile">Areas and hours</NavLink>
          </>
        ) : null}
        {session?.role === "ADMIN" ? (
          <>
            <NavLink href="/admin">All bookings</NavLink>
            <NavLink href="/admin/compliance">Compliance</NavLink>
            <NavLink href="/admin/audit">Audit log</NavLink>
          </>
        ) : null}
      </nav>
      <div className="ml-auto flex shrink-0 flex-nowrap items-center gap-3 text-sm">
        {session ? (
          <>
            <p className="max-w-[12rem] truncate text-cream">
              {session.name}
              <span className="text-gold-300"> · {ROLE_LABEL[session.role]}</span>
            </p>
            <form action={logout}>
              <button className="inline-flex min-h-11 items-center text-gold-200 underline-offset-4 hover:underline" type="submit">
                Sign out
              </button>
            </form>
          </>
        ) : (
          <Link href="/login" className="inline-flex min-h-11 items-center rounded-full bg-gold-400 px-4 font-semibold text-forest-950">
            Sign in
          </Link>
        )}
      </div>
    </>
  );
}
