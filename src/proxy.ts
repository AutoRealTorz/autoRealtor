import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { jwtVerify } from "jose";
import { homeForRole, isRole, safeNext, type Role } from "@/lib/domain";

const COOKIE = "ar_session";

type Guard = Role | "ANY";

function requiredGuard(pathname: string): Guard | null {
  if (pathname === "/buyer" || pathname.startsWith("/buyer/")) return "BUYER";
  if (pathname === "/agent" || pathname.startsWith("/agent/")) return "REALTOR";
  if (pathname === "/admin" || pathname.startsWith("/admin/")) return "ADMIN";
  if (pathname.startsWith("/showings/")) return "ANY";
  return null;
}

async function readRole(token: string | undefined): Promise<Role | null> {
  if (!token) return null;
  const secret = process.env.AUTH_SECRET;
  if (!secret) return null;
  try {
    const { payload } = await jwtVerify(token, new TextEncoder().encode(secret));
    return isRole(payload.role) ? payload.role : null;
  } catch {
    return null;
  }
}

export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const guard = requiredGuard(pathname);
  if (!guard) return NextResponse.next();

  const role = await readRole(request.cookies.get(COOKIE)?.value);
  if (!role) {
    const login = new URL("/login", request.url);
    const next = safeNext(pathname);
    if (next) login.searchParams.set("next", next);
    return NextResponse.redirect(login);
  }

  if (guard !== "ANY" && role !== guard) {
    if (pathname.startsWith("/buyer/transactions/") && role === "ADMIN") {
      return NextResponse.next();
    }
    return NextResponse.redirect(new URL(homeForRole(role), request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/buyer", "/buyer/:path*", "/agent", "/agent/:path*", "/admin", "/admin/:path*", "/showings/:path*"],
};
