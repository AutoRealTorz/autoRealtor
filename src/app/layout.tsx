import type { Metadata, Viewport } from "next";
import { Fraunces, Outfit } from "next/font/google";
import { MobileNav } from "@/components/mobile-nav";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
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
  title: {
    default: "autoRealtor",
    template: "%s · autoRealtor",
  },
  description:
    "Book a Halifax home showing and get matched with an available realtor. A portfolio demo for Milan Gonda of Keller Williams Select Realty.",
  applicationName: "autoRealtor",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "autoRealtor",
    statusBarStyle: "black-translucent",
  },
  formatDetection: {
    telephone: false,
  },
  icons: {
    icon: "/icon.svg",
    apple: "/icon.svg",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#071510",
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
        <SiteHeader />
        <main id="content" className="min-w-0 flex-1">
          {children}
        </main>
        <SiteFooter />
        <MobileNav variant="bar" />
      </body>
    </html>
  );
}
