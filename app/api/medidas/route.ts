import medidas from "@/data/medidas-rutas.json";
import { esIdRuta } from "@/lib/peak/api";
import type { RutaMedida } from "@/lib/asesor";

const porId = new Map((medidas as RutaMedida[]).map((medida) => [medida.id, medida]));

export function GET(request: Request) {
  const id = new URL(request.url).searchParams.get("id");
  if (!id || !esIdRuta(id)) return Response.json({ error: "Identificador de ruta inválido" }, { status: 400 });
  const medida = porId.get(id);
  if (!medida) return Response.json({ error: "Aún no hay medidas para esta ruta" }, { status: 404 });
  return Response.json(medida);
}
