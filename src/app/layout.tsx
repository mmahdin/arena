import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@fontsource-variable/vazirmatn/wght.css";
import "./globals.css";
import { LINKS, SITE } from "@/content/site";

export const metadata: Metadata = {
  metadataBase: new URL(LINKS.site),
  title: { default: SITE.title, template: "%s | تیا" },
  description: SITE.description,
  applicationName: "تیا — Theia",
  alternates: { canonical: "/" },
  keywords: [
    "تیا",
    "Theia",
    "همراه هوشمند",
    "گفت‌وگو",
    "خودشناسی",
    "هوش مصنوعی",
    "گفت‌وگو درباره احساسات",
  ],
  openGraph: {
    type: "website",
    locale: "fa_IR",
    url: LINKS.site,
    siteName: "تیا",
    title: SITE.title,
    description: SITE.description,
  },
  twitter: {
    card: "summary",
    title: SITE.title,
    description: SITE.description,
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#ffffff",
};

/** Runs before paint: light is the default theme; remembers an explicit choice. */
const bootScript = `(function(){var d=document.documentElement;try{var t=localStorage.getItem('theia-theme');d.dataset.theme=t==='dark'?'dark':'light'}catch(e){d.dataset.theme='light'}if(!window.matchMedia('(prefers-reduced-motion: reduce)').matches)d.classList.add('motion')})();`;

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${LINKS.site}#website`,
      url: LINKS.site,
      name: "تیا",
      alternateName: "Theia",
      inLanguage: "fa-IR",
      description: SITE.description,
    },
    {
      "@type": "Organization",
      "@id": `${LINKS.site}#org`,
      name: "تیا",
      alternateName: "Theia",
      url: LINKS.site,
      sameAs: [LINKS.instagram],
    },
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fa" dir="rtl" data-theme="light" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: bootScript }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
