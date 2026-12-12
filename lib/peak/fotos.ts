export interface FotoZona {
  url: string;
  archivo: string;
  autor: string;
  licencia: string;
}

type Info = {
  mime?: string;
  thumburl?: string;
  descriptionurl?: string;
  extmetadata?: { Artist?: { value: string }; LicenseShortName?: { value: string } };
};
const cache = new Map<string, Promise<FotoZona[]>>();

function textoPlano(html = "") {
  const plantilla = document.createElement("template");
  plantilla.innerHTML = html;
  return (plantilla.content.textContent ?? "").replace(/\s+/g, " ").trim();
}

function urlSegura(valor: string | undefined, ...dominios: string[]) {
  if (!valor) return undefined;
  const url = new URL(valor);
  return url.protocol === "https:" && dominios.includes(url.hostname) ? url.href : undefined;
}

export function fotosDeZona(lat: number, lon: number): Promise<FotoZona[]> {
  const coord = `${lat.toFixed(5)}|${lon.toFixed(5)}`;
  const existente = cache.get(coord);
  if (existente) return existente;
  const params = new URLSearchParams({
    action: "query", generator: "geosearch", ggscoord: coord, ggsradius: "3000", ggsnamespace: "6",
    ggslimit: "20", prop: "imageinfo", iiprop: "url|extmetadata|mime", iiurlwidth: "800", format: "json", origin: "*",
  });
  const carga = fetch(`https://commons.wikimedia.org/w/api.php?${params}`, { signal: AbortSignal.timeout(10000) })
    .then(async (res) => {
      if (!res.ok) throw new Error("No hemos podido consultar Wikimedia Commons");
      const datos = await res.json() as { error?: unknown; query?: { pages?: Record<string, { imageinfo?: Info[] }> } };
      if (datos.error) throw new Error("Wikimedia Commons no ha devuelto las fotos");
      return Object.values(datos.query?.pages ?? {}).flatMap(({ imageinfo }): FotoZona[] => {
        const info = imageinfo?.[0];
        if (info?.mime !== "image/jpeg") return [];
        const url = urlSegura(info.thumburl, "upload.wikimedia.org", "thumb.wikimedia.org");
        const archivo = urlSegura(info.descriptionurl, "commons.wikimedia.org");
        const autor = textoPlano(info.extmetadata?.Artist?.value);
        const licencia = textoPlano(info.extmetadata?.LicenseShortName?.value);
        return url && archivo && autor && licencia ? [{ url, archivo, autor, licencia }] : [];
      });
    }).catch((error: unknown) => { cache.delete(coord); throw error; });
  cache.set(coord, carga);
  return carga;
}
