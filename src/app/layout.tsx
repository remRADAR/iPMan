import { PWARegister } from "@/components/pwa-register";
import { CinemaSignalPreloader } from "@/components/cinema-signal";
import { IPTVProvider } from "@/context/iptv-context";
import { generateWebsiteJsonLd } from "@/lib/seo";
import type { Metadata, Viewport } from "next";
import { Orbitron } from "next/font/google";
import "./globals.css";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "");

const orbitron = Orbitron({
  subsets: ["latin"],
  variable: "--font-orbitron",
  display: "swap",
});

export const metadata: Metadata = {
  ...(SITE_URL ? { metadataBase: new URL(SITE_URL) } : {}),
  title: {
    default: "iPMAN — Live TV & Streaming",
    template: "%s | iPMAN",
  },
  description:
    "iPMAN brings live television, sports, news, documentaries and global broadcasts together in one streamlined streaming experience.",
  manifest: "/manifest.json",
  icons: {
    icon: [{ url: "/branding/ipman-cinema-favicon.svg", type: "image/svg+xml" }, { url: "/branding/ipman-logo.png", type: "image/png" }],
    apple: [{ url: "/branding/ipman-logo.png", type: "image/png" }],
    shortcut: ["/branding/ipman-cinema-favicon.svg"],
  },
  keywords: [
    "IPTV",
    "Live TV",
    "Free Live Streaming",
    "M3U Player",
    "HLS Stream Player",
    "Online TV",
    "Sports Live",
    "News Live Stream",
    "Cinematic IPTV Player",
  ],
  authors: [{ name: "iPMAN Project" }, { name: "Usama Sarwar", url: "https://usama.dev" }],
  creator: "iPMAN Project",
  publisher: "iPMAN Project",
  alternates: SITE_URL ? { canonical: SITE_URL } : undefined,
  openGraph: {
    title: "iPMAN — Live TV & Streaming",
    description:
      "Explore live television, sports, news, documentaries and global broadcasts with iPMAN.",
    ...(SITE_URL ? { url: SITE_URL } : {}),
    siteName: "iPMAN",
    images: SITE_URL ? [{ url: `${SITE_URL}/branding/ipman-logo.png`, alt: "iPMAN logo" }] : [],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "iPMAN — Live TV & Streaming",
    description:
      "Explore live television, sports, news, documentaries and global broadcasts with iPMAN.",
    images: SITE_URL ? [`${SITE_URL}/branding/ipman-logo.png`] : undefined,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "iPMAN",
  },
};

export const viewport: Viewport = {
  themeColor: "#7e22ce",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const jsonLd = generateWebsiteJsonLd();

  return (
    <html lang="en" className={`dark ${orbitron.variable}`}>
      <head>
        <link rel="manifest" href="/manifest.json" />
        <link rel="icon" href="/branding/ipman-cinema-favicon.svg" type="image/svg+xml" />
        <link rel="alternate icon" href="/branding/ipman-logo.png" type="image/png" />
        <link rel="apple-touch-icon" href="/branding/ipman-logo.png" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body className="bg-[#09090b] text-zinc-100 antialiased">
        <IPTVProvider>
          {children}
          <PWARegister />
          <CinemaSignalPreloader />
        </IPTVProvider>
      </body>
    </html>
  );
}
