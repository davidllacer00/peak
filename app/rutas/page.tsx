import type { Metadata } from "next";
import { Pagina } from "@/components/Pagina";
import { RoutesSection } from "@/components/RoutesSection";

export const metadata: Metadata = { title: "Todas las rutas" };

export default function Rutas() {
  return (
    <Pagina>
      <RoutesSection />
    </Pagina>
  );
}
