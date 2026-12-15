export const HALIFAX = "America/Halifax";

export const WEEKDAYS = [
  { dayOfWeek: 0, label: "Sunday" },
  { dayOfWeek: 1, label: "Monday" },
  { dayOfWeek: 2, label: "Tuesday" },
  { dayOfWeek: 3, label: "Wednesday" },
  { dayOfWeek: 4, label: "Thursday" },
  { dayOfWeek: 5, label: "Friday" },
  { dayOfWeek: 6, label: "Saturday" },
] as const;

const WEEKDAY_INDEX: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

export type ZonedParts = {
  year: number;
  month: number;
  day: number;
  dayOfWeek: number;
  hour: number;
  minute: number;
  minutes: number;
};

export function zonedParts(date: Date, timeZone: string = HALIFAX): ZonedParts {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone,
    weekday: "short",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  const bag = Object.fromEntries(formatter.formatToParts(date).map((part) => [part.type, part.value]));
  let hour = Number(bag.hour);
  if (hour === 24) hour = 0;
  const minute = Number(bag.minute);
  const dayOfWeek = WEEKDAY_INDEX[bag.weekday];
  if (dayOfWeek === undefined || Number.isNaN(hour) || Number.isNaN(minute)) {
    throw new Error("Could not read that time in Halifax.");
  }
  return {
    year: Number(bag.year),
    month: Number(bag.month),
    day: Number(bag.day),
    dayOfWeek,
    hour,
    minute,
    minutes: hour * 60 + minute,
  };
}

export function zonedDateTimeToUtc(date: string, time: string, timeZone: string = HALIFAX): Date {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) {
    throw new Error("Use a date and a time.");
  }
  const [year, month, day] = date.split("-").map(Number);
  const [hour, minute] = time.split(":").map(Number);
  if (month < 1 || month > 12 || day < 1 || day > 31 || hour > 23 || minute > 59) {
    throw new Error("That date or time is not valid.");
  }

  let utc = Date.UTC(year, month - 1, day, hour, minute, 0);
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const parts = zonedParts(new Date(utc), timeZone);
    const got = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute);
    const want = Date.UTC(year, month - 1, day, hour, minute);
    const delta = want - got;
    if (delta === 0) {
      const check = zonedParts(new Date(utc), timeZone);
      if (
        check.year !== year ||
        check.month !== month ||
        check.day !== day ||
        check.hour !== hour ||
        check.minute !== minute
      ) {
        throw new Error("That local time does not exist in Halifax.");
      }
      return new Date(utc);
    }
    utc += delta;
  }
  throw new Error("Could not place that time in Halifax.");
}

export function formatHalifax(date: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: HALIFAX,
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export function halifaxDateInputValue(date: Date): string {
  const parts = zonedParts(date, HALIFAX);
  return toIso(parts.year, parts.month, parts.day);
}

export function showingTimeOptions(): string[] {
  const options: string[] = [];
  for (let minutes = 9 * 60; minutes <= 17 * 60; minutes += 30) {
    const hour = Math.floor(minutes / 60);
    const minute = minutes % 60;
    options.push(`${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`);
  }
  return options;
}

/** Next Tuesday–Saturday at 11:00 Atlantic, strictly after `from`. */
export function nextSharedShowingSlot(from: Date = new Date()): { date: string; time: string } {
  const today = zonedParts(from, HALIFAX);
  for (let offset = 0; offset < 21; offset += 1) {
    const shifted = addCalendarDays(today.year, today.month, today.day, offset);
    const date = toIso(shifted.year, shifted.month, shifted.day);
    const slot = zonedDateTimeToUtc(date, "11:00");
    const slotParts = zonedParts(slot, HALIFAX);
    if (slotParts.dayOfWeek < 2 || slotParts.dayOfWeek > 6) continue;
    if (slot.getTime() <= from.getTime()) continue;
    return { date, time: "11:00" };
  }
  throw new Error("No upcoming showing day.");
}

function toIso(year: number, month: number, day: number): string {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function addCalendarDays(year: number, month: number, day: number, add: number) {
  const utc = new Date(Date.UTC(year, month - 1, day + add, 12, 0, 0));
  return { year: utc.getUTCFullYear(), month: utc.getUTCMonth() + 1, day: utc.getUTCDate() };
}

export function parseClock(value: string): number | null {
  const match = /^(\d{2}):(\d{2})$/.exec(value);
  if (!match) return null;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour > 23 || minute > 59) return null;
  return hour * 60 + minute;
}

export function formatClock(minutes: number): string {
  const hour = Math.floor(minutes / 60);
  const minute = minutes % 60;
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}
