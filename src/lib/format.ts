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

export function formatCompactCad(amount: number): string {
  if (!Number.isFinite(amount)) return "$0";
  if (Math.abs(amount) >= 1_000_000) {
    const millions = amount / 1_000_000;
    return `$${millions >= 10 ? millions.toFixed(1) : millions.toFixed(2).replace(/0$/, "").replace(/\.$/, "")}M`;
  }
  if (Math.abs(amount) >= 10_000) {
    return `$${Math.round(amount / 1000)}k`;
  }
  return formatCad(amount);
}
