import type { Metadata, Viewport } from "next";
import { Anton, Atkinson_Hyperlegible, Caveat, Young_Serif } from "next/font/google";
import { SITE } from "@/lib/peak/site";
import "./globals.css";

const anton = Anton({ weight: "400", subsets: ["latin"], variable: "--font-anton" });
const young = Young_Serif({ weight: "400", subsets: ["latin"], variable: "--font-young" });
const caveat = Caveat({ subsets: ["latin"], variable: "--font-caveat", preload: false });
const atkinson = Atkinson_Hyperlegible({ weight: ["400", "700"], subsets: ["latin"], variable: "--font-atkinson" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: SITE.title,
  description: SITE.description,
  alternates: { canonical: "/" },
  openGraph: { title: SITE.title, description: SITE.description, siteName: SITE.name, locale: "es_ES", type: "website", url: "/" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#ffffff", viewportFit: "cover" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es" data-scroll-behavior="smooth" className={`${anton.variable} ${young.variable} ${atkinson.variable} ${caveat.variable}`}>
      <body className="antialiased">{children}</body>
    </html>
  );
}
