export type CalendarEventInput = {
  uid: string;
  startsAt: Date;
  durationMinutes: number;
  summary: string;
  location: string;
  description: string;
  organizerName?: string;
  organizerEmail?: string;
};

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

export function formatIcsUtc(date: Date): string {
  return (
    `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}` +
    `T${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}Z`
  );
}

export function escapeIcs(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\r\n/g, "\\n")
    .replace(/\n/g, "\\n")
    .replace(/\r/g, "\\n")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
}

function foldLine(line: string): string {
  if (line.length <= 75) return line;
  const parts: string[] = [];
  let remaining = line;
  parts.push(remaining.slice(0, 75));
  remaining = remaining.slice(75);
  while (remaining.length > 0) {
    parts.push(` ${remaining.slice(0, 74)}`);
    remaining = remaining.slice(74);
  }
  return parts.join("\r\n");
}

export function buildShowingIcs(input: CalendarEventInput): string {
  const end = new Date(input.startsAt.getTime() + input.durationMinutes * 60_000);
  const stamp = formatIcsUtc(new Date());
  const organizer = input.organizerEmail
    ? `ORGANIZER;CN=${escapeIcs(input.organizerName || "autoRealtor")}:MAILTO:${escapeIcs(input.organizerEmail)}`
    : null;

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//autoRealtor//Showing Helper//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${escapeIcs(input.uid)}`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${formatIcsUtc(input.startsAt)}`,
    `DTEND:${formatIcsUtc(end)}`,
    `SUMMARY:${escapeIcs(input.summary)}`,
    `LOCATION:${escapeIcs(input.location)}`,
    `DESCRIPTION:${escapeIcs(input.description)}`,
    organizer,
    "STATUS:CONFIRMED",
    "END:VEVENT",
    "END:VCALENDAR",
  ].filter((line): line is string => Boolean(line));

  return `${lines.map(foldLine).join("\r\n")}\r\n`;
}

export function showingCalendarDescription(input: {
  mlsNumber?: string | null;
  address: string;
  buyerWindow: string;
  brokerage: string;
  realtorName?: string | null;
}): string {
  return [
    input.mlsNumber ? `MLS#: ${input.mlsNumber}` : "MLS#: pasted / not on file",
    `Address: ${input.address}`,
    `Buyer window: ${input.buyerWindow}`,
    `Brokerage: ${input.brokerage}`,
    input.realtorName ? `Realtor: ${input.realtorName}` : null,
    "Book the listing side in ShowingTime. autoRealtor does not submit ShowingTime appointments.",
  ]
    .filter(Boolean)
    .join("\n");
}
