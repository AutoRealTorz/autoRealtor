export function maskEmail(email: string): string {
  const trimmed = email.trim();
  const at = trimmed.indexOf("@");
  if (at <= 0 || at === trimmed.length - 1) return "•••";
  const local = trimmed.slice(0, at);
  const domain = trimmed.slice(at + 1);
  const visible = local.slice(0, 1);
  return `${visible}•••@${domain}`;
}

export function maskBuyerName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "Buyer";
  const first = parts[0] ?? "Buyer";
  const lastInitial = parts.length > 1 ? ` ${parts[parts.length - 1]?.slice(0, 1) ?? ""}.` : "";
  return `${first}${lastInitial}`.trim();
}

export function unclaimedBuyerLabel(neighbourhood: string): string {
  return `Buyer in ${neighbourhood}`;
}
