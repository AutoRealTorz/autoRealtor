import type { ListingPhoto } from "@/lib/listings/types";

export function ListingPhotoArt({
  photo,
  propertyType,
  className = "",
}: {
  photo?: ListingPhoto;
  propertyType: string;
  className?: string;
}) {
  const tone = photo?.tone ?? "#143528";
  const label = photo?.label ?? "Sample";
  return (
    <svg viewBox="0 0 640 400" className={`block h-full w-full ${className}`} role="img" aria-label={`${label} · sample photo`}>
      <rect width="640" height="400" fill={tone} />
      <circle cx="520" cy="70" r="36" fill="#C6A664" opacity="0.9" />
      <path d="M0 280h640v120H0Z" fill="#0E2419" opacity="0.45" />
      {propertyType === "Condo" ? (
        <g>
          <rect x="210" y="70" width="220" height="230" fill="#1B4332" stroke="#E8D5A3" strokeWidth="3" />
          {Array.from({ length: 12 }).map((_, index) => (
            <rect key={index} x={232 + (index % 3) * 58} y={92 + Math.floor(index / 3) * 48} width="30" height="24" fill="#E8D5A3" />
          ))}
        </g>
      ) : (
        <g>
          <path d="M90 290 L320 90 L550 290 V340 H90 Z" fill="#1B4332" stroke="#E8D5A3" strokeWidth="3" />
          <rect x="286" y="220" width="68" height="120" fill="#E8D5A3" />
        </g>
      )}
      <text x="24" y="372" fill="#E8D5A3" fontSize="22" fontFamily="ui-sans-serif, system-ui" letterSpacing="3">
        {label.toUpperCase()} · SAMPLE
      </text>
    </svg>
  );
}
