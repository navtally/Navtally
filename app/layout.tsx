import type { Metadata, Viewport } from "next";
import "@fontsource-variable/plus-jakarta-sans";
import "@fontsource-variable/jetbrains-mono";
import "./globals.css";

import { getSettings } from "@/lib/db";
import { DEFAULT_LANGUAGE, DEFAULT_THEME, directionFor } from "@/lib/preferences";
import type { AppLanguage, ThemePreference } from "@/lib/types";

export const dynamic = "force-dynamic";

const DESCRIPTION =
  "A local-first personal trading journal designed to help traders document, measure, and improve their trading performance.";

// Absolute base for Open Graph / Twitter image URLs. Local-first apps have no
// canonical domain; allow an override without shipping a hard-coded production
// host.
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3100";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Navtally — Personal Trading Journal",
  description: DESCRIPTION,
  applicationName: "Navtally",
  keywords: [
    "trading journal",
    "crypto futures",
    "USDT",
    "SQLite",
    "local-first",
  ],
  manifest: "/brand/site.webmanifest",
  icons: {
    icon: [
      { url: "/brand/favicon.svg", type: "image/svg+xml" },
      { url: "/brand/favicon-32.png", type: "image/png", sizes: "32x32" },
      { url: "/brand/favicon-16.png", type: "image/png", sizes: "16x16" },
    ],
    shortcut: "/brand/favicon.ico",
    apple: [
      {
        url: "/brand/apple-touch-icon.png",
        type: "image/png",
        sizes: "180x180",
      },
    ],
  },
  openGraph: {
    type: "website",
    siteName: "Navtally",
    title: "Navtally — Personal Trading Journal",
    description: DESCRIPTION,
    url: "/",
    images: [
      {
        url: "/brand/og-cover-1200x630.png",
        width: 1200,
        height: 630,
        alt: "Navtally — Personal Trading Journal",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Navtally — Personal Trading Journal",
    description: DESCRIPTION,
    images: ["/brand/og-cover-1200x630.png"],
  },
  appleWebApp: {
    capable: true,
    title: "Navtally",
    statusBarStyle: "black-translucent",
  },
};

export const viewport: Viewport = {
  themeColor: "#08131F",
  colorScheme: "dark light",
  width: "device-width",
  initialScale: 1,
};

function readPreferences(): { language: AppLanguage; theme: ThemePreference } {
  try {
    const settings = getSettings();
    return { language: settings.language, theme: settings.theme };
  } catch {
    return { language: DEFAULT_LANGUAGE, theme: DEFAULT_THEME };
  }
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { language, theme } = readPreferences();
  const dir = directionFor(language);
  // For `system` we default to dark on the server; the inline script below
  // resolves the real OS preference before first paint.
  const initialThemeClass = theme === "light" ? "light" : "dark";

  return (
    <html
      lang={language}
      dir={dir}
      data-theme={theme}
      className={initialThemeClass}
      suppressHydrationWarning
    >
      <body
        className={`min-h-screen bg-ink-950 font-sans text-slate-200 antialiased ${
          language === "fa" ? "font-persian" : ""
        }`}
      >
        <script
          dangerouslySetInnerHTML={{
            __html:
              "(function(){try{var e=document.documentElement;if(e.dataset.theme==='system'){var d=window.matchMedia('(prefers-color-scheme: dark)').matches;e.classList.toggle('dark',d);e.classList.toggle('light',!d);e.dataset.resolvedTheme=d?'dark':'light';e.style.colorScheme=d?'dark':'light';}}catch(_){}})();",
          }}
        />
        {children}
      </body>
    </html>
  );
}
