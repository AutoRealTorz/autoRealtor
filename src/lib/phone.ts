export function digitsOnly(phone: string): string {
  return phone.replace(/\D/g, "");
}

/** Normalize a North American or already-international number to E.164. */
export function normalizePhoneE164(phone: string): string | null {
  const trimmed = phone.trim();
  if (!trimmed) return null;
  const digits = digitsOnly(trimmed);
  if (trimmed.startsWith("+") && digits.length >= 10 && digits.length <= 15) {
    return `+${digits}`;
  }
  if (digits.length === 10) return `+1${digits}`;
  if (digits.length === 11 && digits.startsWith("1")) return `+${digits}`;
  if (digits.length >= 10 && digits.length <= 15) return `+${digits}`;
  return null;
}

export function phonesMatch(left: string | null | undefined, right: string | null | undefined): boolean {
  const a = left ? normalizePhoneE164(left) : null;
  const b = right ? normalizePhoneE164(right) : null;
  return Boolean(a && b && a === b);
}
