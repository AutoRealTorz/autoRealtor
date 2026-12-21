import { getSession } from "@/lib/auth";
import { ROLES } from "@/lib/domain";
import { timingSafeEqualText } from "@/lib/secret-compare";
import { bearerToken, workerSecret } from "@/lib/worker-auth";

export function cronSecret(): string | undefined {
  const value = process.env.CRON_SECRET?.trim();
  return value ? value : undefined;
}

export async function authorizeDdfSync(request: Request): Promise<boolean> {
  const token = bearerToken(request.headers.get("authorization"));
  const cron = cronSecret();
  const worker = workerSecret();
  if (token && cron && timingSafeEqualText(token, cron)) return true;
  if (token && worker && timingSafeEqualText(token, worker)) return true;
  const session = await getSession();
  return session?.role === ROLES.ADMIN;
}
