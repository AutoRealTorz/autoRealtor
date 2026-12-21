"use client";

import Link from "next/link";

export default function GlobalError({
  retry,
  reset,
}: {
  error: Error & { digest?: string };
  retry?: () => void;
  reset?: () => void;
}) {
  return (
    <html lang="en-CA">
      <body style={{ margin: 0, background: "#152C22", color: "#F7F4EE", fontFamily: "ui-sans-serif, system-ui, sans-serif" }}>
        <main style={{ maxWidth: "36rem", margin: "0 auto", padding: "6rem 1.25rem", textAlign: "center" }}>
          <p style={{ letterSpacing: "0.18em", textTransform: "uppercase", fontSize: "0.75rem", fontWeight: 600, color: "#EFC794" }}>
            Gondova
          </p>
          <h1 style={{ marginTop: "0.75rem", fontSize: "2.25rem", color: "#F6EDD9" }}>This page did not load.</h1>
          <p style={{ marginTop: "1rem", lineHeight: 1.6 }}>Try again, or return to the sample listings.</p>
          <div style={{ marginTop: "1.5rem", display: "flex", justifyContent: "center", gap: "0.75rem", flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={() => (retry ?? reset)?.()}
              style={{
                minHeight: 44,
                border: 0,
                borderRadius: 999,
                background: "#EFC794",
                color: "#152C22",
                padding: "0.65rem 1.25rem",
                fontWeight: 600,
              }}
            >
              Try again
            </button>
            <Link
              href="/listings"
              style={{
                minHeight: 44,
                display: "inline-flex",
                alignItems: "center",
                borderRadius: 999,
                border: "1px solid rgba(239,199,148,0.5)",
                color: "#F6EDD9",
                padding: "0.65rem 1.25rem",
                fontWeight: 600,
                textDecoration: "none",
              }}
            >
              Browse listings
            </Link>
          </div>
        </main>
      </body>
    </html>
  );
}
