"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { logout } from "@/app/actions/auth";
import { ROLE_LABEL, type Role } from "@/lib/domain";

type SessionView = { name: string; role: Role } | null;

const TABS = [
  { href: "/listings", label: "Search", match: (path: string) => path === "/" || path.startsWith("/listings") },
  { href: "/buyer/saved", label: "Saved", match: (path: string) => path.startsWith("/buyer/saved") },
  { href: "/buyer", label: "Showings", match: (path: string) => path === "/buyer" || path.startsWith("/showings") },
  { href: "/login", label: "Account", match: (path: string) => path.startsWith("/login") || path.startsWith("/realtor") || path.startsWith("/admin") },
] as const;

export function MobileNav({ variant = "bar" }: { variant?: "header" | "bar" }) {
  const pathname = usePathname();
  const [session, setSession] = useState<SessionView>(null);
  const [openPath, setOpenPath] = useState<string | null>(null);
  const open = openPath === pathname;

  useEffect(() => {
    let cancelled = false;
    fetch("/api/session", { cache: "no-store" })
      .then((response) => response.json())
      .then((body: { session: SessionView }) => {
        if (!cancelled) setSession(body.session);
      })
      .catch(() => {
        if (!cancelled) setSession(null);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const showingsHref = session?.role === "REALTOR" ? "/realtor" : session?.role === "ADMIN" ? "/admin" : "/buyer";
  const accountHref = session ? (session.role === "REALTOR" ? "/realtor" : session.role === "ADMIN" ? "/admin" : "/buyer") : "/login";
  const savedHref = session?.role === "BUYER" || !session ? "/buyer/saved" : showingsHref;

  if (variant === "header") {
    return (
      <div className="lg:hidden">
        <button
          type="button"
          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full bg-gold-400 px-3 text-sm font-semibold text-forest-950"
          aria-expanded={open}
          aria-controls="mobile-drawer"
          onClick={() => setOpenPath((value) => (value === pathname ? null : pathname))}
        >
          {open ? "Close" : "Menu"}
        </button>
        {open ? (
          <div className="fixed inset-0 z-[80]" id="mobile-drawer">
            <button className="absolute inset-0 bg-forest-950/50" type="button" aria-label="Close menu" onClick={() => setOpenPath(null)} />
            <nav
              className="absolute inset-y-0 right-0 flex w-[min(20rem,88vw)] flex-col overflow-y-auto overscroll-contain bg-forest-950 px-4 pb-[calc(5.5rem+env(safe-area-inset-bottom))] pt-[calc(1.25rem+env(safe-area-inset-top))] text-gold-200"
              style={{ touchAction: "pan-y" }}
            >
              <div className="mb-4 flex items-center justify-between gap-3">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-gold-300">
                  {session ? `${session.name} · ${ROLE_LABEL[session.role]}` : "Browse the demo"}
                </p>
                <button
                  type="button"
                  className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full bg-gold-400 px-3 text-sm font-semibold text-forest-950"
                  onClick={() => setOpenPath(null)}
                >
                  Close
                </button>
              </div>
              <DrawerLink href="/listings">Search homes</DrawerLink>
              <DrawerLink href="/listings/paste">Paste a listing</DrawerLink>
              <DrawerLink href="/cashback">Cashback</DrawerLink>
              {session?.role === "BUYER" ? (
                <>
                  <DrawerLink href="/buyer">My file</DrawerLink>
                  <DrawerLink href="/buyer/saved">Saved homes</DrawerLink>
                  <DrawerLink href="/buyer/searches">Saved searches</DrawerLink>
                  <DrawerLink href="/buyer/consent">Consent</DrawerLink>
                  <DrawerLink href="/buyer/messages">Messages</DrawerLink>
                </>
              ) : null}
              {session?.role === "REALTOR" ? (
                <>
                  <DrawerLink href="/realtor">Dispatch</DrawerLink>
                  <DrawerLink href="/realtor/profile">Areas and hours</DrawerLink>
                </>
              ) : null}
              {session?.role === "ADMIN" ? (
                <>
                  <DrawerLink href="/admin">All bookings</DrawerLink>
                  <DrawerLink href="/admin/compliance">Compliance</DrawerLink>
                  <DrawerLink href="/admin/audit">Audit log</DrawerLink>
                </>
              ) : null}
              {session ? (
                <form action={logout} className="mt-4">
                  <button className="inline-flex min-h-11 items-center text-sm font-semibold text-cream" type="submit">
                    Sign out
                  </button>
                </form>
              ) : (
                <DrawerLink href="/login">Sign in</DrawerLink>
              )}
            </nav>
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 border-t border-forest-900/10 bg-paper/95 backdrop-blur lg:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      aria-label="Primary"
    >
      <ul className="grid grid-cols-4">
        {TABS.map((tab) => {
          const href = tab.label === "Saved" ? savedHref : tab.label === "Showings" ? showingsHref : tab.label === "Account" ? accountHref : tab.href;
          const active = tab.match(pathname);
          return (
            <li key={tab.label}>
              <Link
                href={href}
                className={`flex min-h-11 flex-col items-center justify-center px-1 py-2 text-[11px] font-semibold ${
                  active ? "text-forest-950" : "text-muted"
                }`}
              >
                <span className={`mb-1 h-1.5 w-1.5 rounded-full ${active ? "bg-gold-500" : "bg-transparent"}`} />
                {tab.label === "Showings" && session?.role === "REALTOR" ? "Dispatch" : tab.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function DrawerLink({ href, children }: { href: string; children: string }) {
  return (
    <Link
      className="mt-1 inline-flex min-h-11 items-center text-base font-medium text-cream"
      href={href}
    >
      {children}
    </Link>
  );
}
