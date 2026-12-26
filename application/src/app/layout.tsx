// src/app/layout.tsx
import type { Metadata } from "next";
import { Bricolage_Grotesque, Host_Grotesk, IBM_Plex_Mono } from "next/font/google";
import Header from "@/components/header";
import { MotionProvider } from "@/components/MotionProvider";
import { SITE } from "@/config/site";
import "@/styles/globals.css";
import { GoogleAnalytics } from "@next/third-parties/google";

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  axes: ["opsz"],
  variable: "--font-display",
  display: "swap",
});

const hostGrotesk = Host_Grotesk({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-sans",
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  style: ["normal"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: SITE.name,
    template: `%s — ${SITE.domain}`,
  },
  description: SITE.description,
  alternates: {
    canonical: "/",
    types: {
      "application/rss+xml": [{ url: "/rss.xml", title: `${SITE.domain} RSS Feed` }],
    },
  },
  openGraph: {
    title: SITE.name,
    description: SITE.description,
    url: SITE.url,
    siteName: SITE.domain,
    type: "website",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: SITE.name,
    description: SITE.description,
    creator: SITE.twitter,
  },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#ffffff",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${hostGrotesk.variable} ${ibmPlexMono.variable} ${bricolage.variable}`}
    >
      <body className="min-h-screen flex flex-col bg-white text-[#2E2E2B] font-sans antialiased selection:bg-neutral-950 selection:text-white">
        <MotionProvider>
          <Header />
          <main className="flex-1 py-8 md:py-12">{children}</main>
        </MotionProvider>
        <GoogleAnalytics gaId={SITE.gaId} />
      </body>
    </html>
  );
}
