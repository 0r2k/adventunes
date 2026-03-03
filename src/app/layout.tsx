import type { Metadata } from "next";
import { Alegreya, Nunito } from "next/font/google";

import { SiteHeader } from "@/components/layout/site-header";
import { AppProviders } from "@/components/providers";
import { backgroundAssets } from "@/config/backgrounds";

import "./globals.css";

const headingFont = Alegreya({
  variable: "--font-heading",
  subsets: ["latin"],
  weight: ["400", "700", "800"],
});

const bodyFont = Nunito({
  variable: "--font-body",
  subsets: ["latin"],
  weight: ["400", "500", "700"],
});

export const metadata: Metadata = {
  title: "AdvenTunes",
  description: "Adoración en sincronía. Himnario con modos texto/voz/fondo.",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/favicon.ico",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es">
      <body className={`${headingFont.variable} ${bodyFont.variable} bg-stone-950 text-stone-100 antialiased`}>
        <AppProviders>
          <div className="relative min-h-screen overflow-x-hidden">
            <div
              className="pointer-events-none absolute inset-0 -z-10 bg-stone-950"
              style={{
                backgroundImage: `radial-gradient(circle at 20% 20%,rgba(245,158,11,0.18),transparent 45%),radial-gradient(circle at 80% 0%,rgba(239,68,68,0.15),transparent 35%),url(${backgroundAssets.appShell}),linear-gradient(160deg,#0c0a09,#111827,#172554)`,
                backgroundSize: "auto, auto, cover, auto",
                backgroundPosition: "center",
              }}
            />
            <SiteHeader />
            {children}
          </div>
        </AppProviders>
      </body>
    </html>
  );
}
