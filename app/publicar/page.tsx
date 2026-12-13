import type { Metadata } from "next";
import { Pagina } from "@/components/Pagina";
import { AsistentePublicacion } from "@/components/comunidad/publicar/AsistentePublicacion";
import { SoloConDemos } from "@/components/ui/DemoMarca";

export const metadata: Metadata = { title: "Publicar" };

export default function Page() {
  return (
    <Pagina>
      <SoloConDemos><AsistentePublicacion /></SoloConDemos>
    </Pagina>
  );
}
