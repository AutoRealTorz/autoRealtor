import { getSession } from "@/lib/auth";
import { ROLES } from "@/lib/domain";
import { timingSafeEqualText } from "@/lib/secret-compare";

export function workerSecret(): string | undefined {
  const value = process.env.WORKER_SECRET?.trim();
  return value ? value : undefined;
}

export function bearerToken(header: string | null): string | null {
  if (!header) return null;
  const match = header.match(/^Bearer\s+(.+)$/i);
  return match?.[1]?.trim() || null;
}

export async function authorizeWorker(request: Request): Promise<boolean> {
  const secret = workerSecret();
  const token = bearerToken(request.headers.get("authorization"));
  if (secret && token && timingSafeEqualText(token, secret)) return true;
  const session = await getSession();
  return session?.role === ROLES.ADMIN;
}
