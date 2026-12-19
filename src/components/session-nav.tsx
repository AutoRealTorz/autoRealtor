"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { logout } from "@/app/actions/auth";
import { ROLE_LABEL, type Role } from "@/lib/domain";

type SessionView = { name: string; role: Role } | null;

export function SessionNav() {
  const [session, setSession] = useState<SessionView>(null);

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

  return (
    <>
      <nav className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-gold-200">
        <Link className="inline-flex min-h-11 items-center hover:text-cream" href="/listings">
          Search
        </Link>
        <Link className="inline-flex min-h-11 items-center hover:text-cream" href="/listings/paste">
          Paste a listing
        </Link>
        <Link className="inline-flex min-h-11 items-center hover:text-cream" href="/cashback">
          Cashback
        </Link>
        {session?.role === "BUYER" ? (
          <>
            <Link className="inline-flex min-h-11 items-center hover:text-cream" href="/buyer">
              My file
            </Link>
            <Link className="inline-flex min-h-11 items-center hover:text-cream" href="/buyer/saved">
              Saved
            </Link>
            <Link className="inline-flex min-h-11 items-center hover:text-cream" href="/buyer/searches">
              Searches
            </Link>
            <Link className="inline-flex min-h-11 items-center hover:text-cream" href="/buyer/consent">
              Consent
            </Link>
            <Link className="inline-flex min-h-11 items-center hover:text-cream" href="/buyer/messages">
              Messages
            </Link>
          </>
        ) : null}
        {session?.role === "REALTOR" ? (
          <>
            <Link className="inline-flex min-h-11 items-center hover:text-cream" href="/realtor">
              Dispatch
            </Link>
            <Link className="inline-flex min-h-11 items-center hover:text-cream" href="/realtor/profile">
              Areas and hours
            </Link>
          </>
        ) : null}
        {session?.role === "ADMIN" ? (
          <>
            <Link className="inline-flex min-h-11 items-center hover:text-cream" href="/admin">
              All bookings
            </Link>
            <Link className="inline-flex min-h-11 items-center hover:text-cream" href="/admin/compliance">
              Compliance
            </Link>
            <Link className="inline-flex min-h-11 items-center hover:text-cream" href="/admin/audit">
              Audit log
            </Link>
          </>
        ) : null}
      </nav>
      <div className="ml-auto flex flex-wrap items-center gap-3 text-sm">
        {session ? (
          <>
            <p className="text-cream">
              {session.name}
              <span className="text-gold-300"> · {ROLE_LABEL[session.role]}</span>
            </p>
            <form action={logout}>
              <button className="text-gold-200 underline-offset-4 hover:underline" type="submit">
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
