import { isFictionalAgentSeedEnabled } from "@/lib/demo-mode";

export const FICTIONAL_AGENT_EMAILS = [
  "camille@demo.gondova.ca",
  "priya@demo.gondova.ca",
  "owen@demo.gondova.ca",
] as const;

export const LAUNCH_AGENT_EMAIL = "milan@demo.gondova.ca";

export function isFictionalAgentEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  return (FICTIONAL_AGENT_EMAILS as readonly string[]).includes(email.trim().toLowerCase());
}

export function isLaunchAgentEmail(email: string | null | undefined): boolean {
  return email?.trim().toLowerCase() === LAUNCH_AGENT_EMAIL;
}

export function shouldDisplayRealtor(email: string | null | undefined): boolean {
  if (!isFictionalAgentEmail(email)) return true;
  return isFictionalAgentSeedEnabled();
}

export function fictionalAgentWhere() {
  if (isFictionalAgentSeedEnabled()) return {};
  return {
    user: {
      email: { notIn: [...FICTIONAL_AGENT_EMAILS] },
    },
  };
}
