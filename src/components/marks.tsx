import Image from "next/image";
import Link from "next/link";

export function Logo({ tone = "dark" }: { tone?: "dark" | "light" }) {
  const wordmark = tone === "light" ? "text-forest-950" : "text-cream";
  const markSrc = tone === "light" ? "/brand/gondova-mark.png" : "/brand/gondova-mark-transparent.png";
  return (
    <Link href="/" className={`gondova-logo ${wordmark}`} data-gondova-logo>
      <Image
        src={markSrc}
        alt=""
        width={52}
        height={52}
        sizes="(min-width: 1024px) 52px, 44px"
        className={tone === "light" ? "gondova-mark rounded-md" : "gondova-mark"}
        data-gondova-mark
        preload
        fetchPriority="high"
      />
      <span className="gondova-wordmark" data-gondova-wordmark>
        Gondova
      </span>
    </Link>
  );
}

export function HomeMark({ type }: { type: string }) {
  const condo = type === "Condo";
  const row = type === "Row house" || type === "Townhouse";
  const semi = type === "Semi-detached";
  return (
    <svg viewBox="0 0 640 360" className="block h-auto w-full" aria-hidden>
      <rect width="640" height="360" fill="#152C22" />
      <circle cx="528" cy="72" r="34" fill="#EFC794" />
      <path d="M0 268h640" stroke="#EFC794" strokeOpacity="0.28" />
      {condo ? (
        <g>
          <rect x="220" y="64" width="200" height="214" fill="#1F4A38" stroke="#EFC794" strokeWidth="3" />
          {Array.from({ length: 12 }).map((_, index) => (
            <rect
              key={index}
              x={240 + (index % 3) * 54}
              y={84 + Math.floor(index / 3) * 46}
              width="28"
              height="22"
              fill="#EFC794"
            />
          ))}
        </g>
      ) : null}
      {row ? (
        <g>
          {[0, 1, 2].map((index) => (
            <path
              key={index}
              d={`M${80 + index * 180} 270 L${155 + index * 180} 120 L${230 + index * 180} 270 Z`}
              fill={index === 1 ? "#1F4A38" : "#142B21"}
              stroke="#EFC794"
              strokeWidth="3"
            />
          ))}
        </g>
      ) : null}
      {semi ? (
        <g>
          <path d="M90 270 L230 110 L370 270 Z" fill="#1F4A38" stroke="#EFC794" strokeWidth="3" />
          <path d="M300 270 L450 130 L580 270 Z" fill="#142B21" stroke="#EFC794" strokeWidth="3" />
        </g>
      ) : null}
      {!condo && !row && !semi ? (
        <g>
          <path d="M100 270 L320 86 L540 270 V320 H100 Z" fill="#1F4A38" stroke="#EFC794" strokeWidth="3" />
          <rect x="430" y="78" width="26" height="64" fill="#EFC794" />
          <rect x="286" y="214" width="68" height="106" fill="#F6EDD9" />
        </g>
      ) : null}
      <text x="28" y="332" fill="#EFC794" fontSize="22" fontFamily="ui-sans-serif, system-ui" letterSpacing="4">
        SAMPLE
      </text>
    </svg>
  );
}
