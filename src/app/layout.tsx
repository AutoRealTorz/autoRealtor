import type { Metadata, Viewport } from "next";
import { Fraunces, Outfit } from "next/font/google";
import { DemoModeBanner } from "@/components/DemoModeBanner";
import { JsonLd } from "@/components/json-ld";
import { MobileNav } from "@/components/mobile-nav";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { brandOgImage } from "@/lib/brand";
import { isDemoListingDataEnabled } from "@/lib/demo-mode";
import { HOME_DESCRIPTION, HOME_TITLE, organizationJsonLd, realEstateAgentJsonLd } from "@/lib/seo";
import "./globals.css";

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
});

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://gondova.ca"),
  title: {
    default: HOME_TITLE,
    template: "%s · Gondova",
  },
  description: HOME_DESCRIPTION,
  applicationName: "Gondova",
  manifest: "/manifest.webmanifest",
  openGraph: {
    title: HOME_TITLE,
    description: HOME_DESCRIPTION,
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
    title: HOME_TITLE,
    description: HOME_DESCRIPTION,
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
        <a href="#content" className="skip-link">
          Skip to main content
        </a>
        <JsonLd data={organizationJsonLd()} />
        <JsonLd data={realEstateAgentJsonLd()} />
        <SiteHeader />
        <DemoModeBanner enabled={isDemoListingDataEnabled()} />
        <main id="content" tabIndex={-1} className="min-w-0 flex-1 overflow-x-hidden">
          {children}
        </main>
        <SiteFooter />
        <MobileNav variant="bar" />
      </body>
    </html>
  );
}
