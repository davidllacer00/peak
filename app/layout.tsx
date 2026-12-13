import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { SITE } from "@/lib/peak/site";
import "./globals.css";
import { Apariencia } from "@/components/Apariencia";
import { SincronizarCuenta } from "@/components/SincronizarCuenta";

// Una sola familia variable: un archivo para todos los pesos.
const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: SITE.title,
  description: SITE.description,
  alternates: { canonical: "/" },
  openGraph: { title: SITE.title, description: SITE.description, siteName: SITE.name, locale: "es_ES", type: "website", url: "/" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#f6f7f5", viewportFit: "cover" };

// Quien abre la web por primera vez ve antes la bienvenida. Va en línea para que la portada no asome.
const PRIMERA_VEZ = 'try{if(location.pathname==="/"&&!location.hash&&!JSON.parse(localStorage.getItem("peak:preferencias")||"{}").completado)location.replace("/bienvenida")}catch{}';

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es" data-scroll-behavior="smooth" className={jakarta.variable}>
      <body className="antialiased"><script dangerouslySetInnerHTML={{ __html: PRIMERA_VEZ }} /><Apariencia /><SincronizarCuenta />{children}</body>
    </html>
  );
}
