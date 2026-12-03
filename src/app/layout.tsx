import type { Metadata, Viewport } from "next";
import { DM_Sans, Unbounded } from "next/font/google";
import { Background } from "@/components/Background";
import { DemoBanner, Footer, Header } from "@/components/Chrome";
import { ADSENSE_CLIENT, APP_NAME, SITE_DESCRIPTION, SITE_URL } from "@/lib/constants";
import "./globals.css";

const unbounded = Unbounded({ variable: "--font-unbounded", subsets: ["latin"], weight: ["500", "600", "700", "800"] });
const dmSans = DM_Sans({ variable: "--font-dm-sans", subsets: ["latin"] });

/** Fallback for pages without their own title; the home page sets its own. */
const HOME_TITLE = `${APP_NAME}: find your Spotify Wrapped audio twin`;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: HOME_TITLE, template: `%s · ${APP_NAME}` },
  description: SITE_DESCRIPTION,
  applicationName: APP_NAME,
  keywords: [
    "audio twin",
    "Spotify audio twin",
    "Spotify audio twin finder",
    "audio twin finder",
    "Wrapped audio twin",
    "Spotify Wrapped audio twin",
    "find my audio twin",
    "Spotify Wrapped",
    "music twin",
  ],
  // Canonical URLs are set per public page: one here would point every page at the home page.
  openGraph: {
    type: "website",
    siteName: APP_NAME,
    title: HOME_TITLE,
    description: SITE_DESCRIPTION,
    locale: "en_US",
  },
  twitter: { card: "summary_large_image", title: HOME_TITLE, description: SITE_DESCRIPTION },
  formatDetection: { telephone: false },
  // Proves to Google AdSense that we own the site.
  other: { "google-adsense-account": ADSENSE_CLIENT },
};

export const viewport: Viewport = {
  themeColor: "#0e0e0e",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${unbounded.variable} ${dmSans.variable}`}>
      <body className="flex min-h-dvh flex-col">
        {/* Google AdSense: Auto ads, placed by Google, and Google's own consent
            message for the EU, UK and Switzerland (both set up in AdSense).
            React moves an async script into <head>, where AdSense wants it. */}
        <script async src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}`} crossOrigin="anonymous" />
        <Background />
        <DemoBanner />
        <Header />
        <main className="relative z-10 flex flex-1 flex-col overflow-x-clip">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
