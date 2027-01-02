import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { IBM_Plex_Mono, IBM_Plex_Sans } from "next/font/google";
import { SITE_ORIGIN, seo } from "@/data/seo";
import { SITE } from "@/data/site";
import { AppEffects } from "@/components/app/app-effects";
import { APPEARANCE_SCRIPT } from "@/utils/appearance";
import "./globals.css";

const plexSans = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-plex-sans",
});
const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-plex-mono",
});

export const metadata: Metadata = {
  ...(SITE_ORIGIN && { metadataBase: new URL(SITE_ORIGIN) }),
  applicationName: SITE.name,
  openGraph: seo("/").openGraph ?? null,
  title: { default: `${SITE.name}: ${SITE.tagline}`, template: `%s | ${SITE.name}` },
  description: SITE.description,
  authors: [{ name: SITE.author }],
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f5f7fa" },
    { media: "(prefers-color-scheme: dark)", color: "#090e1a" },
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // The inline script may remove "dark" before React hydrates.
    <html
      lang="en"
      suppressHydrationWarning
      className={`dark ${plexSans.variable} ${plexMono.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: APPEARANCE_SCRIPT }} />
      </head>
      <body className="font-sans antialiased">
        <a
          href="#content"
          className="sr-only z-60 rounded-lg bg-primary px-4 py-2 font-medium text-on-primary focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
        >
          Skip to content
        </a>
        {children}
        <AppEffects />
      </body>
    </html>
  );
}
