"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import type { Role } from "@/lib/domain";

export type SessionView = { name: string; role: Role } | null;

export function useSessionView() {
  const pathname = usePathname();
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
  }, [pathname]);

  return session;
}
