"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useRef, useState } from "react";
import { logout } from "@/app/actions/auth";
import { ROLE_LABEL } from "@/lib/domain";
import { useDialogFocus } from "@/lib/use-dialog";
import { useSessionView } from "@/lib/use-session-view";

type Tab = {
  href: string;
  label: string;
  match: (path: string) => boolean;
  icon: "search" | "saved" | "showings" | "account" | "dispatch" | "hours" | "bookings" | "compliance" | "cashback";
};

export function MobileNav({ variant = "bar" }: { variant?: "header" | "bar" }) {
  const pathname = usePathname();
  const session = useSessionView();
  const [openPath, setOpenPath] = useState<string | null>(null);
  const open = openPath === pathname;
  const drawerRef = useRef<HTMLDivElement>(null);
  const closeDrawer = useCallback(() => setOpenPath(null), []);
  useDialogFocus({
    open: variant === "header" && open,
    containerRef: drawerRef,
    onClose: closeDrawer,
  });

  const tabs = tabsForRole(session?.role);

  if (variant === "header") {
    return (
      <div className="lg:hidden">
        <button
          type="button"
          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full bg-gold-400 px-3 text-sm font-semibold text-forest-950"
          aria-expanded={open}
          aria-controls="mobile-drawer"
          aria-haspopup="dialog"
          onClick={() => setOpenPath((value) => (value === pathname ? null : pathname))}
        >
          {open ? "Close" : "Menu"}
        </button>
        {open ? (
          <div
            ref={drawerRef}
            className="fixed inset-0 z-[80]"
            id="mobile-drawer"
            role="dialog"
            aria-modal="true"
            aria-labelledby="mobile-drawer-title"
            tabIndex={-1}
          >
            <button className="absolute inset-0 bg-forest-950/70" type="button" aria-label="Close menu" onClick={closeDrawer} />
            <nav
              className="absolute inset-y-0 right-0 flex w-[min(20rem,88vw)] flex-col overflow-y-auto overscroll-contain bg-forest-950 px-4 pb-[calc(5.5rem+env(safe-area-inset-bottom))] pt-[calc(1.25rem+env(safe-area-inset-top))] text-gold-200 shadow-[-24px_0_50px_-28px_rgba(0,0,0,0.55)]"
              style={{ touchAction: "pan-y" }}
              aria-label="Site"
            >
              <div className="mb-5 flex items-center justify-between gap-3">
                <p id="mobile-drawer-title" className="min-w-0 truncate text-xs font-semibold uppercase tracking-[0.16em] text-gold-300">
                  {session ? `${session.name} · ${ROLE_LABEL[session.role]}` : "Browse the demo"}
                </p>
                <button
                  type="button"
                  className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full bg-gold-400 px-3 text-sm font-semibold text-forest-950"
                  onClick={closeDrawer}
                  data-dialog-initial-focus
                >
                  Close
                </button>
              </div>
              <DrawerLink href="/listings" current={pathname}>
                Search homes
              </DrawerLink>
              <DrawerLink href="/listings/paste" current={pathname}>
                Paste a listing
              </DrawerLink>
              <DrawerLink href="/cashback" current={pathname}>
                Cashback
              </DrawerLink>
              <DrawerLink href="/buyers" current={pathname}>
                Buyer guides
              </DrawerLink>
              {session?.role === "BUYER" ? (
                <>
                  <DrawerLink href="/buyer" current={pathname}>
                    My file
                  </DrawerLink>
                  <DrawerLink href="/buyer/saved" current={pathname}>
                    Saved homes
                  </DrawerLink>
                  <DrawerLink href="/buyer/searches" current={pathname}>
                    Saved searches
                  </DrawerLink>
                  <DrawerLink href="/buyer/consent" current={pathname}>
                    Consent
                  </DrawerLink>
                  <DrawerLink href="/buyer/messages" current={pathname}>
                    Messages
                  </DrawerLink>
                </>
              ) : null}
              {session?.role === "REALTOR" ? (
                <>
                  <DrawerLink href="/agent" current={pathname}>
                    Dispatch
                  </DrawerLink>
                  <DrawerLink href="/agent/profile" current={pathname}>
                    Areas and hours
                  </DrawerLink>
                </>
              ) : null}
              {session?.role === "ADMIN" ? (
                <>
                  <DrawerLink href="/admin" current={pathname}>
                    All bookings
                  </DrawerLink>
                  <DrawerLink href="/admin/compliance" current={pathname}>
                    Compliance
                  </DrawerLink>
                  <DrawerLink href="/admin/audit" current={pathname}>
                    Audit log
                  </DrawerLink>
                </>
              ) : null}
              {session ? (
                <form action={logout} className="mt-6">
                  <button
                    className="inline-flex min-h-11 w-full items-center justify-center rounded-full border border-gold-300/40 px-4 text-sm font-semibold text-cream"
                    type="submit"
                  >
                    Sign out
                  </button>
                </form>
              ) : (
                <DrawerLink href="/login" current={pathname}>
                  Sign in
                </DrawerLink>
              )}
            </nav>
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 h-[calc(var(--bottom-nav)+env(safe-area-inset-bottom))] border-t border-forest-900/10 bg-paper/95 backdrop-blur print:hidden lg:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      aria-label="Primary"
      data-print-hide
    >
      <ul className="grid h-full grid-cols-4">
        {tabs.map((tab) => {
          const active = tab.match(pathname);
          return (
            <li key={tab.label}>
              <Link
                href={tab.href}
                className={`flex min-h-11 flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-[11px] font-semibold ${
                  active ? "text-forest-950" : "text-forest-800/70"
                }`}
              >
                <TabIcon name={tab.icon} active={active} />
                {tab.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function tabsForRole(role: string | undefined): Tab[] {
  if (role === "REALTOR") {
    return [
      { href: "/listings", label: "Search", match: (path) => path === "/" || path.startsWith("/listings"), icon: "search" },
      { href: "/agent", label: "Dispatch", match: (path) => path === "/agent" || path.startsWith("/showings") || path.startsWith("/agent/transactions"), icon: "dispatch" },
      { href: "/agent/profile", label: "Hours", match: (path) => path.startsWith("/agent/profile"), icon: "hours" },
      { href: "/cashback", label: "Cashback", match: (path) => path.startsWith("/cashback"), icon: "cashback" },
    ];
  }
  if (role === "ADMIN") {
    return [
      { href: "/listings", label: "Search", match: (path) => path === "/" || path.startsWith("/listings"), icon: "search" },
      { href: "/admin", label: "Bookings", match: (path) => path === "/admin" || path.startsWith("/showings"), icon: "bookings" },
      { href: "/admin/compliance", label: "Review", match: (path) => path.startsWith("/admin/compliance"), icon: "compliance" },
      { href: "/admin/audit", label: "Audit", match: (path) => path.startsWith("/admin/audit"), icon: "hours" },
    ];
  }
  if (role === "BUYER") {
    return [
      { href: "/listings", label: "Search", match: (path) => path === "/" || path.startsWith("/listings"), icon: "search" },
      { href: "/buyer/saved", label: "Saved", match: (path) => path.startsWith("/buyer/saved"), icon: "saved" },
      { href: "/buyer", label: "Showings", match: (path) => path === "/buyer" || path.startsWith("/buyer/journeys") || path.startsWith("/showings"), icon: "showings" },
      { href: "/buyer/messages", label: "Inbox", match: (path) => path.startsWith("/buyer/messages") || path.startsWith("/buyer/consent") || path.startsWith("/buyer/searches"), icon: "account" },
    ];
  }
  return [
    { href: "/listings", label: "Search", match: (path) => path === "/" || path.startsWith("/listings"), icon: "search" },
    { href: "/buyer/saved", label: "Saved", match: (path) => path.startsWith("/buyer/saved"), icon: "saved" },
    { href: "/login?next=/buyer", label: "Showings", match: (path) => path.startsWith("/showings") || path === "/buyer", icon: "showings" },
    { href: "/login", label: "Account", match: (path) => path.startsWith("/login") || path.startsWith("/register"), icon: "account" },
  ];
}

function DrawerLink({ href, current, children }: { href: string; current: string; children: string }) {
  const active = current === href || (href !== "/" && current.startsWith(`${href}/`));
  return (
    <Link
      className={`mt-1 inline-flex min-h-11 items-center rounded-xl px-3 text-base font-medium ${
        active ? "bg-gold-400/20 text-gold-300" : "text-cream hover:bg-white/5"
      }`}
      href={href}
      aria-current={active ? "page" : undefined}
    >
      {children}
    </Link>
  );
}

function cashbackIcon(stroke: string) {
  return (
    <>
      <circle cx="12" cy="12" r="7.5" stroke={stroke} />
      <path d="M12 8.2v7.6M9.6 10.2c.5-.8 1.3-1.2 2.4-1.2 1.4 0 2.3.7 2.3 1.8 0 2.4-4.7 1.3-4.7 3.6 0 1 .9 1.8 2.4 1.8 1.1 0 2-.4 2.5-1.2" stroke={stroke} />
    </>
  );
}

function TabIcon({ name, active }: { name: Tab["icon"]; active: boolean }) {
  const stroke = active ? "#152C22" : "#4F5F57";
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden fill="none" stroke={stroke} strokeWidth="1.8">
      {name === "search" ? (
        <>
          <circle cx="11" cy="11" r="6.5" />
          <path d="M16 16.5 20 20.5" />
        </>
      ) : null}
      {name === "saved" ? <path d="M7 4.5h10v15l-5-3.2-5 3.2z" /> : null}
      {name === "showings" || name === "bookings" ? (
        <>
          <rect x="4" y="5.5" width="16" height="14" rx="2" />
          <path d="M8 3.5v4M16 3.5v4M4 10h16" />
        </>
      ) : null}
      {name === "account" ? (
        <>
          <circle cx="12" cy="9" r="3.2" />
          <path d="M5.5 19c1.4-3 3.6-4.5 6.5-4.5S17.1 16 18.5 19" />
        </>
      ) : null}
      {name === "dispatch" ? <path d="M5 12h11l-3.5-3.5M16 12l-3.5 3.5M5 6.5h14M5 17.5h14" /> : null}
      {name === "hours" ? (
        <>
          <circle cx="12" cy="12" r="7.5" />
          <path d="M12 8v4.2l2.6 1.6" />
        </>
      ) : null}
      {name === "compliance" ? <path d="M12 3.5 19 6.5v5.2c0 4.2-2.8 7.2-7 8.8-4.2-1.6-7-4.6-7-8.8V6.5z" /> : null}
      {name === "cashback" ? cashbackIcon(stroke) : null}
    </svg>
  );
}
