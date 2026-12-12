import type { ReactNode } from "react";
import { Footer } from "./Footer";
import { Header } from "./Header";

export function Pagina({ children }: { children: ReactNode }) {
  return (
    <>
      <a href="#contenido" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[1200] focus:rounded-field focus:bg-card focus:p-3">Saltar al contenido</a>
      <Header />
      <main id="contenido">{children}</main>
      <Footer />
    </>
  );
}
