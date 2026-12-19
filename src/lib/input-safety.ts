const CONTROL_CHARS = /[\u0000-\u001F\u007F]/;

export function containsControlChars(value: string): boolean {
  return CONTROL_CHARS.test(value);
}

export function rejectControlChars(value: string, label: string): string | null {
  if (containsControlChars(value)) {
    return `${label} cannot contain control characters.`;
  }
  return null;
}

export function sanitizeDownloadFilename(name: string): string {
  const cleaned = name
    .replace(/[\r\n"]/g, "")
    .replace(/[^\w.\- ()[\]]+/g, "_")
    .replace(/^\.+/, "")
    .slice(0, 120)
    .trim();
  return cleaned || "document";
}
