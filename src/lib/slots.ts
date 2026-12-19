const SLOT_MS = 60 * 60 * 1000;

export function occupiedSlotStarts(startsAt: Date, durationMinutes: number): Date[] {
  const start = startsAt.getTime();
  const end = start + Math.max(durationMinutes, 1) * 60_000;
  const slots: Date[] = [];
  let cursor = Math.floor(start / SLOT_MS) * SLOT_MS;
  while (cursor < end) {
    slots.push(new Date(cursor));
    cursor += SLOT_MS;
  }
  return slots;
}

export function intervalsOverlap(
  aStart: Date,
  aDurationMinutes: number,
  bStart: Date,
  bDurationMinutes: number,
): boolean {
  const a0 = aStart.getTime();
  const a1 = a0 + aDurationMinutes * 60_000;
  const b0 = bStart.getTime();
  const b1 = b0 + bDurationMinutes * 60_000;
  return a0 < b1 && b0 < a1;
}
