import type { ListingPhoto } from "./types";

const TONES = ["#1b4332", "#143528", "#2d6a4f", "#0e2419", "#3d5a4c", "#245c45"];

export function photosFor(slug: string, propertyType: string): ListingPhoto[] {
  const labels =
    propertyType === "Condo"
      ? ["Building", "Living room", "Kitchen", "Bedroom", "View"]
      : ["Front", "Living room", "Kitchen", "Primary bedroom", "Yard"];
  return labels.map((label, index) => ({
    id: `${slug}-${index}`,
    label,
    tone: TONES[index % TONES.length],
  }));
}
