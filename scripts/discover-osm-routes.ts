/**
 * Descubre rutas de senderismo señalizadas (PR-CV, SL-CV...) en OpenStreetMap
 * dentro de zonas de la Comunitat Valenciana y propone un catálogo variado.
 *
 *   npm run routes:discover                 → escribe data/meta/_candidatas.json
 *   npm run routes:discover -- --seleccionar → además crea data/catalogo-rutas.json
 *                                             (si no existe; no machaca uno editado)
 *   npm run routes:discover -- --max-segundos 150 → para tras ese tiempo; al relanzar
 *                                             continúa por la zona siguiente (reanudable)
 *
 * Así no hay que adivinar ids: todo sale de OSM y el equipo revisa la selección.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { overpass, type OverpassElement } from "../lib/osm";
import type { CatalogEntry } from "../lib/route-meta";

/** Zonas [sur, oeste, norte, este]. Cajas aproximadas alrededor de cada sierra/paraje. */
const ZONAS: { zona: string; bbox: [number, number, number, number]; max: number }[] = [
  { zona: "Penyagolosa", bbox: [40.15, -0.45, 40.3, -0.25], max: 3 },
  { zona: "Serra d'Espadà", bbox: [39.82, -0.55, 40.0, -0.25], max: 3 },
  { zona: "Serra Calderona", bbox: [39.62, -0.6, 39.82, -0.3], max: 3 },
  { zona: "Alto Palancia", bbox: [39.8, -0.8, 40.05, -0.55], max: 2 },
  { zona: "Desert de les Palmes", bbox: [40.03, -0.05, 40.12, 0.1], max: 2 },
  { zona: "Rincón de Ademuz", bbox: [39.95, -1.45, 40.25, -1.05], max: 2 },
  { zona: "Chulilla y Los Serranos", bbox: [39.6, -0.98, 39.75, -0.78], max: 2 },
  { zona: "Montgó", bbox: [38.77, 0.05, 38.83, 0.2], max: 2 },
  { zona: "Puig Campana y Aitana", bbox: [38.55, -0.35, 38.68, -0.14], max: 3 },
  { zona: "Serra Gelada", bbox: [38.52, -0.12, 38.58, -0.02], max: 2 },
  { zona: "Serra de Mariola", bbox: [38.65, -0.65, 38.78, -0.45], max: 2 },
  { zona: "Albufera y Devesa", bbox: [39.25, -0.36, 39.4, -0.28], max: 1 },
];

interface Candidata {
  zona: string;
  osm_relation_id: number;
  nombre: string | null;
  ref: string | null;
  network: string | null;
  operator: string | null;
  from: string | null;
  to: string | null;
  roundtrip: string | null;
  tamano_caja_km: number;
}

const slugify = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);

function boxKm(e: OverpassElement): number {
  const b = e.bounds;
  if (!b) return 0;
  const dLat = (b.maxlat - b.minlat) * 111;
  const dLon = (b.maxlon - b.minlon) * 111 * Math.cos(((b.minlat + b.maxlat) / 2) * (Math.PI / 180));
  return Math.round(Math.hypot(dLat, dLon) * 10) / 10;
}

async function main() {
  const seleccionar = process.argv.includes("--seleccionar");
  const maxIdx = process.argv.indexOf("--max-segundos");
  const limite = maxIdx > -1 ? Date.now() + Number(process.argv[maxIdx + 1]) * 1000 : Infinity;
  const dir = path.join(process.cwd(), "data", "meta");
  mkdirSync(dir, { recursive: true });
  const candPath = path.join(dir, "_candidatas.json");
  // Reanudable: conserva lo ya descubierto y salta las zonas hechas.
  const candidatas: Candidata[] = existsSync(candPath) ? (JSON.parse(readFileSync(candPath, "utf8")) as Candidata[]) : [];
  const zonasPath = path.join(dir, "_zonas-descubiertas.json");
  const zonasHechas = new Set<string>(
    existsSync(zonasPath) && existsSync(candPath) ? (JSON.parse(readFileSync(zonasPath, "utf8")) as string[]) : [],
  );
  const vistos = new Set<number>(candidatas.map((c) => c.osm_relation_id));

  for (const z of ZONAS) {
    if (zonasHechas.has(z.zona)) continue;
    if (Date.now() > limite) {
      console.log("Tiempo agotado: relanza el comando para seguir con las zonas que faltan.");
      return;
    }
    const [s, w, n, e] = z.bbox;
    const q = `[out:json][timeout:90];
      relation["type"="route"]["route"="hiking"](${s},${w},${n},${e});
      out tags bb;`;
    process.stdout.write(`· ${z.zona}… `);
    const els = await overpass(q);
    let n0 = 0;
    for (const el of els) {
      if (vistos.has(el.id)) continue;
      vistos.add(el.id);
      const t = el.tags ?? {};
      candidatas.push({
        zona: z.zona,
        osm_relation_id: el.id,
        nombre: t["name"] ?? t["name:es"] ?? t["name:ca"] ?? null,
        ref: t["ref"] ?? null,
        network: t["network"] ?? null,
        operator: t["operator"] ?? null,
        from: t["from"] ?? null,
        to: t["to"] ?? null,
        roundtrip: t["roundtrip"] ?? null,
        tamano_caja_km: boxKm(el),
      });
      n0++;
    }
    console.log(`${n0} relaciones`);
    writeFileSync(candPath, JSON.stringify(candidatas, null, 2) + "\n");
    zonasHechas.add(z.zona);
    writeFileSync(zonasPath, JSON.stringify([...zonasHechas], null, 2) + "\n");
    await new Promise((r) => setTimeout(r, 1500)); // cortesía con Overpass
  }
  console.log(`\n${candidatas.length} candidatas → data/meta/_candidatas.json`);

  if (!seleccionar) return;
  const catPath = path.join(process.cwd(), "data", "catalogo-rutas.json");
  if (existsSync(catPath)) {
    console.log("data/catalogo-rutas.json ya existe: no lo sobrescribo (bórralo si quieres regenerarlo).");
    return;
  }

  // Selección: rutas locales/regionales con nombre (PR/SL), descartando GR enormes y
  // variantes sin nombre; tamaño de caja entre 1 y 15 km (rutas de un día).
  const elegibles = candidatas.filter(
    (c) =>
      c.nombre &&
      (c.network === "lwn" || c.network === "rwn" || /^(PR|SL)/i.test(c.ref ?? "")) &&
      !/^GR/i.test(c.ref ?? "") &&
      c.tamano_caja_km >= 1 &&
      c.tamano_caja_km <= 15,
  );
  const catalogo: CatalogEntry[] = [];
  const slugs = new Set<string>();
  for (const z of ZONAS) {
    const deZona = elegibles
      .filter((c) => c.zona === z.zona)
      // variedad: alterna cortas y largas
      .sort((a, b) => a.tamano_caja_km - b.tamano_caja_km);
    const picks: Candidata[] = [];
    while (picks.length < z.max && deZona.length > 0) {
      picks.push((picks.length % 2 === 0 ? deZona.pop() : deZona.shift()) as Candidata);
    }
    for (const c of picks) {
      let slug = slugify(`${c.ref ?? ""} ${c.nombre ?? ""}`) || `osm-${c.osm_relation_id}`;
      if (slugs.has(slug)) slug = `${slug}-${c.osm_relation_id}`;
      slugs.add(slug);
      catalogo.push({
        slug,
        osm_relation_id: c.osm_relation_id,
        zona: c.zona,
        nombre_esperado: [c.ref, c.nombre].filter(Boolean).join(" · "),
      });
    }
  }
  writeFileSync(catPath, JSON.stringify(catalogo, null, 2) + "\n");
  console.log(`Catálogo propuesto con ${catalogo.length} rutas → data/catalogo-rutas.json (revísalo).`);
}

main().catch((e: unknown) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
