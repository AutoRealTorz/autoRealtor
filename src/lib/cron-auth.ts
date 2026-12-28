import { cronSecret } from "@/lib/ddf/auth";
import { timingSafeEqualText } from "@/lib/secret-compare";
import { bearerToken } from "@/lib/worker-auth";

/** Vercel Cron and operators authenticate with `Authorization: Bearer $CRON_SECRET`. */
export function authorizeCronSecret(request: Request): boolean {
  const secret = cronSecret();
  const token = bearerToken(request.headers.get("authorization"));
  return Boolean(secret && token && timingSafeEqualText(token, secret));
}
