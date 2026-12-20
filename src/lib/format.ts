export function formatCad(amount: number): string {
  const hasCents = Math.round(amount * 100) % 100 !== 0;
  return new Intl.NumberFormat("en-CA", {
    style: "currency",
    currency: "CAD",
    minimumFractionDigits: hasCents ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatCount(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

export function weekdayLabel(dayOfWeek: number): string {
  return ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][dayOfWeek] ?? "Day";
}

export function formatDaysOnMarket(days: number): string {
  return days === 1 ? "1 day on market" : `${days} days on market`;
}

export function listingPlaceLabel(neighbourhood: string, city: string): string {
  return neighbourhood.trim().toLowerCase() === city.trim().toLowerCase() ? city : `${neighbourhood} · ${city}`;
}
