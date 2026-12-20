import { getSession } from "@/lib/auth";
import { ROLES } from "@/lib/domain";
import { bearerToken, workerSecret } from "@/lib/worker-auth";

export function cronSecret(): string | undefined {
  const value = process.env.CRON_SECRET?.trim();
  return value ? value : undefined;
}

export async function authorizeDdfSync(request: Request): Promise<boolean> {
  const token = bearerToken(request.headers.get("authorization"));
  const cron = cronSecret();
  const worker = workerSecret();
  if (token && cron && token === cron) return true;
  if (token && worker && token === worker) return true;
  const session = await getSession();
  return session?.role === ROLES.ADMIN;
}
