/**
 * Descarga desde OpenStreetMap las rutas de data/catalogo-rutas.json:
 *   · data/gpx/<slug>.gpx        GPX de la relación (Waymarked Trails; si falla, Overpass)
 *   · data/meta/<slug>.osm.json  etiquetas OSM, municipio/provincia, terreno y POIs reales
 *   · data/meta/<slug>.json      plantilla de campos manuales (solo si no existe)
 *
 *   npm run routes:fetch               → todas
 *   npm run routes:fetch -- --solo <slug>
 *   npm run routes:fetch -- --forzar   → vuelve a descargar aunque exista el GPX
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { chainSegments, haversine, type LatLon } from "../lib/geo";
import { parseGpx } from "../lib/gpx";
import {
  OSM_ATTRIBUTION,
  OSM_LICENSE,
  fetchRelationGpxFromOverpass,
  fetchRelationTags,
  fetchWaymarkedGpx,
  overpass,
} from "../lib/osm";
import { CatalogSchema, PROVINCIAS, type RouteMeta, type CatalogEntry } from "../lib/route-meta";

const ROOT = process.cwd();
const GPX_DIR = path.join(ROOT, "data", "gpx");
const META_DIR = path.join(ROOT, "data", "meta");

export interface OsmPoi {
  tipo: "fuente" | "mirador" | "refugio" | "cima" | "aparcamiento" | "parada_bus";
  nombre: string | null;
  lat: number;
  lon: number;
  osm_id: string;
  etiquetas: Record<string, string>;
}

export interface OsmSidecar {
  osm_relation_id: number;
  descargado_en: string;
  gpx_origen: "waymarked" | "overpass";
  etiquetas: Record<string, string>;
  municipio_inicio: string | null;
  provincia: (typeof PROVINCIAS)[number] | null;
  terreno: {
    km_por_clase: Record<string, number>;
    tipo_terreno: string[];
    superficie_dominante: string | null;
    sac_scale_max: string | null;
  };
  pois: OsmPoi[];
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function provinciaDesdeOsm(nombre: string | undefined): (typeof PROVINCIAS)[number] | null {
  if (!nombre) return null;
  const n = nombre.toLowerCase();
  if (n.includes("castell")) return "Castellón";
  if (n.includes("alacant") || n.includes("alicante")) return "Alicante";
  if (n.includes("valència") || n.includes("valencia")) return "Valencia";
  return null;
}

/** Municipio (admin_level 8) y provincia (admin_level 6) del punto de inicio. */
async function adminDe(p: LatLon): Promise<{ municipio: string | null; provincia: (typeof PROVINCIAS)[number] | null }> {
  const els = await overpass(
    `[out:json][timeout:30];is_in(${p.lat},${p.lon})->.a;area.a["boundary"="administrative"]["admin_level"~"^(6|8)$"];out tags;`,
  );
  const tags = (lvl: string) => els.find((e) => e.tags?.["admin_level"] === lvl)?.tags;
  return {
    municipio: tags("8")?.["name"] ?? null,
    provincia: provinciaDesdeOsm(tags("6")?.["name"] ?? tags("6")?.["name:es"]),
  };
}

const SAC = ["hiking", "mountain_hiking", "demanding_mountain_hiking", "alpine_hiking", "demanding_alpine_hiking", "difficult_alpine_hiking"];

function claseTerreno(t: Record<string, string>): string {
  const hw = t["highway"] ?? "";
  const surface = t["surface"] ?? "";
  const sac = SAC.indexOf(t["sac_scale"] ?? "");
  if (hw === "via_ferrata" || t["via_ferrata_scale"]) return "via_ferrata";
  if (hw === "steps") return "escaleras";
  if (sac >= 3) return "trepada";
  if (["rock", "bare_rock"].includes(surface)) return "roca";
  if (["sand"].includes(surface)) return "arena";
  if (["mud", "dirt;mud"].includes(surface)) return "barro";
  if (["asphalt", "paved", "concrete", "paving_stones", "sett"].includes(surface)) return "asfalto";
  if (["residential", "tertiary", "secondary", "unclassified", "living_street", "primary"].includes(hw) && !surface)
    return "asfalto";
  if (["stone", "pebblestone", "rocky", "gravel", "scree"].includes(surface) || sac === 2) return "pedregoso";
  if (hw === "track") return "pista";
  if (hw === "service") return surface && !["asphalt", "paved", "concrete"].includes(surface) ? "pista" : "asfalto";
  if (["path", "footway", "bridleway", "cycleway"].includes(hw)) return sac === 1 || t["trail_visibility"] === "bad" ? "senda_estrecha" : "sendero";
  return "sendero";
}

/** Terreno real a partir de las etiquetas de los ways de la relación (longitud por clase). */
async function terrenoDe(relId: number): Promise<OsmSidecar["terreno"]> {
  const els = await overpass(`[out:json][timeout:90];relation(${relId});way(r);out tags geom;`);
  const km: Record<string, number> = {};
  let sacMax = -1;
  for (const w of els) {
    const pts = (w.geometry ?? []).filter((p): p is { lat: number; lon: number } => p !== null);
    let len = 0;
    for (let i = 1; i < pts.length; i++) len += haversine(pts[i - 1]!, pts[i]!);
    const t = w.tags ?? {};
    const c = claseTerreno(t);
    km[c] = (km[c] ?? 0) + len / 1000;
    sacMax = Math.max(sacMax, SAC.indexOf(t["sac_scale"] ?? ""));
  }
  const total = Object.values(km).reduce((s, v) => s + v, 0);
  const ordenadas = Object.entries(km).sort((a, b) => b[1] - a[1]);
  for (const k of Object.keys(km)) km[k] = Math.round((km[k] ?? 0) * 100) / 100;
  return {
    km_por_clase: km,
    // Clases con al menos el 5 % del recorrido.
    tipo_terreno: ordenadas.filter(([, v]) => total > 0 && v / total >= 0.05).map(([k]) => k),
    superficie_dominante: ordenadas[0]?.[0] ?? null,
    sac_scale_max: sacMax >= 0 ? (SAC[sacMax] ?? null) : null,
  };
}

/** POIs reales de OSM junto al recorrido. */
async function poisDe(relId: number): Promise<OsmPoi[]> {
  const q = `[out:json][timeout:90];
    relation(${relId});way(r)->.w;
    (
      nwr(around.w:150)["amenity"="drinking_water"];
      nwr(around.w:150)["natural"="spring"];
      nwr(around.w:150)["man_made"="water_tap"];
      nwr(around.w:150)["tourism"="viewpoint"];
      nwr(around.w:200)["amenity"="shelter"];
      nwr(around.w:200)["tourism"~"^(alpine_hut|wilderness_hut)$"];
      node(around.w:120)["natural"="peak"];
      nwr(around.w:300)["amenity"="parking"];
      node(around.w:300)["highway"="bus_stop"];
    );
    out center tags;`;
  const els = await overpass(q);
  const out: OsmPoi[] = [];
  for (const e of els) {
    const t = e.tags ?? {};
    const lat = e.lat ?? e.center?.lat;
    const lon = e.lon ?? e.center?.lon;
    if (lat === undefined || lon === undefined) continue;
    const tipo: OsmPoi["tipo"] | null =
      t["amenity"] === "drinking_water" || t["natural"] === "spring" || t["man_made"] === "water_tap"
        ? "fuente"
        : t["tourism"] === "viewpoint"
          ? "mirador"
          : t["amenity"] === "shelter" || t["tourism"] === "alpine_hut" || t["tourism"] === "wilderness_hut"
            ? "refugio"
            : t["natural"] === "peak"
              ? "cima"
              : t["amenity"] === "parking"
                ? "aparcamiento"
                : t["highway"] === "bus_stop"
                  ? "parada_bus"
                  : null;
    if (!tipo) continue;
    out.push({ tipo, nombre: t["name"] ?? null, lat, lon, osm_id: `${e.type}/${e.id}`, etiquetas: t });
  }
  return out;
}

function plantillaMeta(c: CatalogEntry, tags: Record<string, string>, side: OsmSidecar): RouteMeta {
  const nombre = tags["name"] ?? tags["name:es"] ?? tags["name:ca"] ?? c.nombre_esperado ?? c.slug;
  const sacToTec: Record<string, number> = {
    hiking: 1, mountain_hiking: 2, demanding_mountain_hiking: 3, alpine_hiking: 4,
    demanding_alpine_hiking: 5, difficult_alpine_hiking: 5,
  };
  const fuentes = side.pois.filter((p) => p.tipo === "fuente").length;
  const deducido = [
    "Pre-rellenado automáticamente desde OSM (revisar):",
    `municipio/provincia por is_in del punto de inicio`,
    `tipo_terreno y superficie_dominante por etiquetas highway/surface/sac_scale de los ways (${JSON.stringify(side.terreno.km_por_clase)} km)`,
    side.terreno.sac_scale_max ? `dificultad_tecnica desde sac_scale máximo (${side.terreno.sac_scale_max})` : null,
    fuentes > 0 ? `agua_disponible=true porque OSM marca ${fuentes} fuente(s) a <150 m (pueden ir secas)` : "agua: OSM no marca fuentes; que no aparezcan NO significa que no haya → null",
    `zona del catálogo: ${c.zona}`,
  ]
    .filter(Boolean)
    .join(" · ");

  return {
    slug: c.slug,
    nombre,
    descripcion: tags["description"] ?? tags["description:es"] ?? null,
    codigo_oficial: tags["ref"] ?? null,
    osm_relation_id: c.osm_relation_id,
    provincia: side.provincia,
    comarca: null,
    municipio_inicio: side.municipio_inicio,
    espacio_natural: null,
    dificultad: null,
    dificultad_tecnica: side.terreno.sac_scale_max ? (sacToTec[side.terreno.sac_scale_max] ?? null) : null,
    esfuerzo_fisico: null,
    tipo_terreno: side.terreno.tipo_terreno as RouteMeta["tipo_terreno"],
    superficie_dominante: (side.terreno.superficie_dominante as RouteMeta["superficie_dominante"]) ?? null,
    exposicion_sol: null,
    sombra_pct: null,
    agua_disponible: fuentes > 0 ? true : null,
    agua_notas: fuentes > 0 ? `${fuentes} fuente(s) marcadas en OSM junto al recorrido; comprobar caudal en verano.` : null,
    cobertura_movil: null,
    mejor_epoca: [],
    meses_a_evitar: [],
    riesgos: [],
    apta_perros: null,
    apta_ninos: null,
    orientacion_predominante: null,
    aparcamiento_desc: null,
    aparcamiento_coste_eur: null,
    aparcamiento_plazas_aprox: null,
    transporte_publico: null,
    fuente: `OpenStreetMap, relación ${c.osm_relation_id}${tags["operator"] ? ` (señalizada por ${tags["operator"]})` : ""}`,
    fuente_url: `https://www.openstreetmap.org/relation/${c.osm_relation_id}`,
    licencia: OSM_LICENSE,
    atribucion: OSM_ATTRIBUTION,
    verificada: false,
    consejos: [],
    puntos_interes: [],
    _notas_equipo: deducido,
  };
}

async function procesar(c: CatalogEntry, forzar: boolean): Promise<string> {
  const gpxPath = path.join(GPX_DIR, `${c.slug}.gpx`);
  const sidePath = path.join(META_DIR, `${c.slug}.osm.json`);
  const metaPath = path.join(META_DIR, `${c.slug}.json`);
  if (!forzar && existsSync(gpxPath) && existsSync(sidePath)) return "ya descargada";

  const tags = await fetchRelationTags(c.osm_relation_id);
  const nombre = tags["name"] ?? c.nombre_esperado ?? c.slug;
  if (tags["route"] !== "hiking" && tags["route"] !== "foot") {
    throw new Error(`la relación ${c.osm_relation_id} no es una ruta de senderismo (route=${tags["route"]})`);
  }

  let gpx: string;
  let origen: OsmSidecar["gpx_origen"] = "waymarked";
  try {
    gpx = await fetchWaymarkedGpx(c.osm_relation_id);
  } catch {
    origen = "overpass";
    gpx = await fetchRelationGpxFromOverpass(c.osm_relation_id, nombre);
  }
  const parsed = parseGpx(gpx);
  const { points } = chainSegments(parsed.segments);
  const inicio = points[0];
  if (!inicio) throw new Error("GPX sin puntos");

  await sleep(1000);
  const admin = await adminDe(inicio);
  await sleep(1000);
  const terreno = await terrenoDe(c.osm_relation_id);
  await sleep(1000);
  const pois = await poisDe(c.osm_relation_id);

  const side: OsmSidecar = {
    osm_relation_id: c.osm_relation_id,
    descargado_en: new Date().toISOString(),
    gpx_origen: origen,
    etiquetas: tags,
    municipio_inicio: admin.municipio,
    provincia: admin.provincia,
    terreno,
    pois,
  };

  writeFileSync(gpxPath, gpx);
  writeFileSync(sidePath, JSON.stringify(side, null, 2) + "\n");
  if (!existsSync(metaPath)) writeFileSync(metaPath, JSON.stringify(plantillaMeta(c, tags, side), null, 2) + "\n");
  return `ok (${origen}, ${pois.length} POIs, ${admin.municipio ?? "municipio ?"})`;
}

async function main() {
  mkdirSync(GPX_DIR, { recursive: true });
  mkdirSync(META_DIR, { recursive: true });
  const catPath = path.join(ROOT, "data", "catalogo-rutas.json");
  if (!existsSync(catPath)) throw new Error("Falta data/catalogo-rutas.json (ejecuta antes: npm run routes:discover -- --seleccionar)");
  const catalogo = CatalogSchema.parse(JSON.parse(readFileSync(catPath, "utf8")));
  const soloIdx = process.argv.indexOf("--solo");
  const solo = soloIdx > -1 ? process.argv[soloIdx + 1] : undefined;
  const forzar = process.argv.includes("--forzar");

  const fallidas: { slug: string; motivo: string }[] = [];
  for (const c of catalogo.filter((x) => !solo || x.slug === solo)) {
    process.stdout.write(`· ${c.slug} (${c.osm_relation_id})… `);
    try {
      console.log(await procesar(c, forzar));
    } catch (e) {
      const motivo = e instanceof Error ? e.message : String(e);
      fallidas.push({ slug: c.slug, motivo });
      console.log(`FALLO: ${motivo}`);
    }
    await sleep(1500);
  }
  if (fallidas.length) {
    writeFileSync(path.join(META_DIR, "_pendientes-descarga.json"), JSON.stringify(fallidas, null, 2) + "\n");
    console.log(`\n${fallidas.length} ruta(s) sin GPX → data/meta/_pendientes-descarga.json (aportad el GPX a mano en data/gpx/).`);
  }
}

main().catch((e: unknown) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
