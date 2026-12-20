import type { Metadata, Viewport } from "next";
import { Fraunces, Outfit } from "next/font/google";
import { DemoModeBanner } from "@/components/DemoModeBanner";
import { JsonLd } from "@/components/json-ld";
import { MobileNav } from "@/components/mobile-nav";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { brandOgImage } from "@/lib/brand";
import { isDemoListingDataEnabled } from "@/lib/demo-mode";
import { organizationJsonLd } from "@/lib/seo";
import "./globals.css";

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
});

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
});

const siteDescription =
  "Book a Halifax home showing and get matched with an available agent. A portfolio demo for Milan Gonda of Keller Williams Select Realty.";

export const metadata: Metadata = {
  metadataBase: new URL("https://gondova.ca"),
  title: {
    default: "Gondova",
    template: "%s · Gondova",
  },
  description: siteDescription,
  applicationName: "Gondova",
  manifest: "/manifest.webmanifest",
  openGraph: {
    title: "Gondova",
    description: siteDescription,
    url: "https://gondova.ca",
    siteName: "Gondova",
    locale: "en_CA",
    type: "website",
    images: [brandOgImage],
  },
  robots: {
    index: true,
    follow: true,
  },
  twitter: {
    card: "summary_large_image",
    title: "Gondova",
    description: siteDescription,
    images: [brandOgImage.url],
  },
  appleWebApp: {
    capable: true,
    title: "Gondova",
    statusBarStyle: "black-translucent",
  },
  formatDetection: {
    telephone: false,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#152C22",
  colorScheme: "light",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-CA" className={`${outfit.variable} ${fraunces.variable} min-h-full antialiased`}>
      <body className="flex min-h-dvh flex-col">
        <a
          href="#content"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-cream focus:px-4 focus:py-2"
        >
          Skip to content
        </a>
        <JsonLd data={organizationJsonLd()} />
        <SiteHeader />
        <DemoModeBanner enabled={isDemoListingDataEnabled()} />
        <main id="content" className="min-w-0 flex-1 overflow-x-hidden">
          {children}
        </main>
        <SiteFooter />
        <MobileNav variant="bar" />
      </body>
    </html>
  );
}
