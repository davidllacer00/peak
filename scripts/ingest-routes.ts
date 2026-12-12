/**
 * Ingesta de rutas: GPX → métricas calculadas → Supabase. Idempotente (upsert por slug).
 *
 *   npm run routes:ingest                         → carga en Supabase (service role, .env.local)
 *   npm run routes:ingest -- --dry-run            → calcula e informa, sin escribir en BD
 *   npm run routes:ingest -- --sql salida.sql     → genera SQL idempotente en vez de usar la API
 *   npm run routes:ingest -- --solo <slug>
 *
 * Para cada data/gpx/<slug>.gpx:
 *   1. Lee data/meta/<slug>.json (campos manuales) y data/meta/<slug>.osm.json (si existe).
 *   2. Calcula distancia (haversine), desnivel ± con suavizado e histéresis, altitudes,
 *      pendientes, circularidad, duración MIDE; simplifica el track; perfil a ruta_puntos.
 *      Si el GPX no trae elevación, la pide a Open-Meteo (MDT Copernicus 90 m).
 *   3. Si faltan consejos en el meta, genera 2–3 basados en hechos y los guarda en el meta.
 *   4. Upsert de rutas + reemplazo de ruta_puntos, puntos_interes y consejos del equipo.
 *   5. Informe: cargadas, con datos incompletos y pendientes → data/meta/_informe-ingesta.json
 */
import { config as loadEnv } from "dotenv";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { haversine, resample, toLineStringWkt, toPointWkt, type LatLon } from "../lib/geo";
import { parseGpx } from "../lib/gpx";
import { fetchElevations } from "../lib/open-meteo";
import { generarConsejos, sugerirDificultad, sugerirEsfuerzo, type PoiConDistancia } from "../lib/route-advice";
import { computeRouteMetrics, type RouteMetrics } from "../lib/route-metrics";
import { RouteMetaSchema, camposPendientes, type RouteMeta } from "../lib/route-meta";
import type { OsmSidecar } from "./fetch-osm-routes";

loadEnv({ path: ".env.local" });
loadEnv();

const ROOT = process.cwd();
const GPX_DIR = path.join(ROOT, "data", "gpx");
const META_DIR = path.join(ROOT, "data", "meta");

type Row = Record<string, unknown>;

interface Writer {
  upsertRuta(row: Row): Promise<void>;
  replaceChildren(slug: string, perfil: Row[], pois: Row[], consejos: Row[]): Promise<void>;
  uploadGpx(slug: string, gpx: string): Promise<string | null>;
  finish(): Promise<void>;
}

// ---------------------------------------------------------------------------
// Escritura vía supabase-js (service role)
// ---------------------------------------------------------------------------
function supabaseWriter(): Writer {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Faltan NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY en .env.local (o usa --dry-run / --sql)");
  const sb: SupabaseClient = createClient(url, key, { auth: { persistSession: false } });
  const must = <T>(r: { data: T; error: { message: string } | null }, what: string): T => {
    if (r.error) throw new Error(`${what}: ${r.error.message}`);
    return r.data;
  };
  const idOf = async (slug: string): Promise<string> => {
    const data = must(await sb.from("rutas").select("id").eq("slug", slug).single(), "buscar ruta");
    return (data as { id: string }).id;
  };
  return {
    async upsertRuta(row) {
      must(await sb.from("rutas").upsert(row, { onConflict: "slug" }), "upsert rutas");
    },
    async replaceChildren(slug, perfil, pois, consejos) {
      const id = await idOf(slug);
      must(await sb.from("ruta_puntos").delete().eq("ruta_id", id), "borrar perfil");
      for (let i = 0; i < perfil.length; i += 500) {
        must(await sb.from("ruta_puntos").insert(perfil.slice(i, i + 500).map((p) => ({ ...p, ruta_id: id }))), "insertar perfil");
      }
      must(await sb.from("puntos_interes").delete().eq("ruta_id", id).in("fuente", ["osm", "gpx", "equipo"]), "borrar POIs");
      if (pois.length) must(await sb.from("puntos_interes").insert(pois.map((p) => ({ ...p, ruta_id: id }))), "insertar POIs");
      must(
        await sb.from("consejos").delete().eq("ruta_id", id).is("autor_id", null).in("origen", ["equipo", "fuente_enlazada"]),
        "borrar consejos del equipo",
      );
      if (consejos.length) must(await sb.from("consejos").insert(consejos.map((c) => ({ ...c, ruta_id: id }))), "insertar consejos");
    },
    async uploadGpx(slug, gpx) {
      const { error } = await sb.storage
        .from("gpx")
        .upload(`${slug}.gpx`, new Blob([gpx], { type: "application/gpx+xml" }), { upsert: true, contentType: "application/gpx+xml" });
      if (error) {
        console.warn(`   (no se pudo subir el GPX a Storage: ${error.message})`);
        return null;
      }
      return sb.storage.from("gpx").getPublicUrl(`${slug}.gpx`).data.publicUrl;
    },
    async finish() {},
  };
}

// ---------------------------------------------------------------------------
// Escritura como SQL idempotente (para aplicarlo con psql, el SQL editor o el MCP)
// ---------------------------------------------------------------------------
function sqlWriter(outFile: string): Writer {
  const parts: string[] = ["-- Generado por scripts/ingest-routes.ts. Idempotente.", "begin;"];
  const lit = (s: string) => `'${s.replace(/'/g, "''")}'`;
  const json = (v: unknown) => {
    const s = JSON.stringify(v);
    if (s.includes("$j$")) throw new Error("El JSON contiene $j$");
    return `$j$${s}$j$::jsonb`;
  };
  const rid = (slug: string) => `(select id from public.rutas where slug = ${lit(slug)})`;
  return {
    async upsertRuta(row) {
      const cols = Object.keys(row);
      const upd = cols.filter((c) => c !== "slug").map((c) => `${c} = excluded.${c}`).join(", ");
      parts.push(
        `insert into public.rutas (${cols.join(", ")})\n  select ${cols.join(", ")} from jsonb_populate_record(null::public.rutas, ${json(row)})\n  on conflict (slug) do update set ${upd};`,
      );
    },
    async replaceChildren(slug, perfil, pois, consejos) {
      const ins = (table: string, rows: Row[], extraWhere = "") => {
        parts.push(`delete from public.${table} where ruta_id = ${rid(slug)}${extraWhere};`);
        if (!rows.length) return;
        const cols = Object.keys(rows[0] as Row);
        parts.push(
          `insert into public.${table} (ruta_id, ${cols.join(", ")})\n  select ${rid(slug)}, ${cols.map((c) => `r.${c}`).join(", ")} from jsonb_populate_recordset(null::public.${table}, ${json(rows)}) r;`,
        );
      };
      ins("ruta_puntos", perfil);
      ins("puntos_interes", pois, ` and fuente in ('osm', 'gpx', 'equipo')`);
      ins("consejos", consejos, ` and autor_id is null and origen in ('equipo', 'fuente_enlazada')`);
    },
    async uploadGpx() {
      return null;
    },
    async finish() {
      parts.push("commit;");
      writeFileSync(outFile, parts.join("\n\n") + "\n");
      console.log(`\nSQL escrito en ${outFile}`);
    },
  };
}

// ---------------------------------------------------------------------------

function nearestOnProfile(p: LatLon, dense: { lat: number; lon: number; distM: number }[]) {
  let best = { d: Infinity, distM: 0 };
  for (const q of dense) {
    const d = haversine(p, q);
    if (d < best.d) best = { d, distM: q.distM };
  }
  return best;
}

interface Informe {
  generado_en: string;
  cargadas: { slug: string; distancia_km: number; desnivel_pos_m: number; elevacion: string; avisos: string[] }[];
  incompletas: { slug: string; campos_pendientes: string[] }[];
  pendientes: { slug: string; motivo: string }[];
}

async function main() {
  const args = process.argv.slice(2);
  const dry = args.includes("--dry-run");
  const sqlIdx = args.indexOf("--sql");
  const soloIdx = args.indexOf("--solo");
  const solo = soloIdx > -1 ? args[soloIdx + 1] : undefined;
  const writer: Writer | null = dry ? null : sqlIdx > -1 ? sqlWriter(args[sqlIdx + 1] ?? "ingesta.sql") : supabaseWriter();

  const informe: Informe = { generado_en: new Date().toISOString(), cargadas: [], incompletas: [], pendientes: [] };

  const gpxFiles = readdirSync(GPX_DIR).filter((f) => f.toLowerCase().endsWith(".gpx")).sort();
  const slugsGpx = new Set(gpxFiles.map((f) => f.replace(/\.gpx$/i, "")));

  // Rutas del catálogo sin GPX → pendientes
  const catPath = path.join(ROOT, "data", "catalogo-rutas.json");
  if (existsSync(catPath)) {
    const cat = JSON.parse(readFileSync(catPath, "utf8")) as { slug: string }[];
    for (const c of cat) if (!slugsGpx.has(c.slug)) informe.pendientes.push({ slug: c.slug, motivo: "sin GPX en data/gpx" });
  }

  for (const file of gpxFiles) {
    const slug = file.replace(/\.gpx$/i, "");
    if (solo && slug !== solo) continue;
    process.stdout.write(`· ${slug}… `);
    try {
      const gpxText = readFileSync(path.join(GPX_DIR, file), "utf8");
      const gpx = parseGpx(gpxText);

      const metaPath = path.join(META_DIR, `${slug}.json`);
      if (!existsSync(metaPath)) {
        // Plantilla mínima: sin fuente/licencia no se puede publicar (no las inventamos).
        writeFileSync(
          metaPath,
          JSON.stringify({ slug, nombre: gpx.name ?? slug, fuente: "", licencia: "", atribucion: "", verificada: false }, null, 2) + "\n",
        );
        throw new Error(`faltaba data/meta/${slug}.json: creada plantilla; rellenad fuente, licencia y atribución`);
      }
      const metaRaw: unknown = JSON.parse(readFileSync(metaPath, "utf8"));
      const parsedMeta = RouteMetaSchema.safeParse(metaRaw);
      if (!parsedMeta.success) {
        throw new Error(
          `meta inválido: ${parsedMeta.error.issues.slice(0, 4).map((i) => `${i.path.join(".")} ${i.message}`).join("; ")}`,
        );
      }
      const meta: RouteMeta = parsedMeta.data;
      const sidePath = path.join(META_DIR, `${slug}.osm.json`);
      const side: OsmSidecar | null = existsSync(sidePath) ? (JSON.parse(readFileSync(sidePath, "utf8")) as OsmSidecar) : null;

      const m: RouteMetrics = await computeRouteMetrics(gpx, (pts) => fetchElevations(pts));

      // POIs: OSM + GPX waypoints + los añadidos por el equipo, con distancia al track
      const dense = resample(m.track.map((p) => ({ ...p, ele: null })), 20);
      const poisRaw = [
        ...(side?.pois ?? []).map((p) => ({ tipo: p.tipo, nombre: p.nombre, lat: p.lat, lon: p.lon, notas: null as string | null, fuente: "osm" as const, osm_id: p.osm_id })),
        ...meta.puntos_interes.map((p) => ({ ...p })),
      ];
      const pois = poisRaw
        .map((p) => {
          const near = nearestOnProfile(p, dense);
          return { ...p, distM: near.d, km: near.distM / 1000 };
        })
        .filter((p) => {
          if (p.fuente !== "osm") return true;
          // Aparcamientos y paradas solo cerca del inicio o del final.
          if (p.tipo === "aparcamiento" || p.tipo === "parada_bus") {
            return Math.min(haversine(p, m.inicio), haversine(p, m.fin)) <= 1000;
          }
          return true;
        });
      const poisConDist: PoiConDistancia[] = pois.map((p) => ({ tipo: p.tipo, nombre: p.nombre, distancia_desde_inicio_km: p.km }));

      // Consejos: si el meta no trae, se generan desde los datos y se guardan en el meta para editarlos.
      let consejos = meta.consejos;
      if (consejos.length === 0) {
        consejos = generarConsejos(m, poisConDist);
        writeFileSync(metaPath, JSON.stringify({ ...(metaRaw as object), consejos }, null, 2) + "\n");
      }

      const pendientes = camposPendientes({ ...meta, consejos });
      const dificultad = meta.dificultad ?? sugerirDificultad(m, meta.dificultad_tecnica);
      const esfuerzo = meta.esfuerzo_fisico ?? sugerirEsfuerzo(m);
      if (!meta.dificultad) pendientes.push("dificultad (sugerida por km-esfuerzo)");
      if (!meta.esfuerzo_fisico) pendientes.push("esfuerzo_fisico (sugerido por km-esfuerzo)");

      const gpxUrl =
        (writer ? await writer.uploadGpx(slug, gpxText) : null) ??
        (meta.osm_relation_id
          ? `https://hiking.waymarkedtrails.org/api/v1/details/relation/${meta.osm_relation_id}/geometry/gpx`
          : meta.fuente_url);

      const row: Row = {
        slug,
        nombre: meta.nombre,
        descripcion: meta.descripcion,
        codigo_oficial: meta.codigo_oficial,
        osm_relation_id: meta.osm_relation_id,
        provincia: meta.provincia,
        comarca: meta.comarca,
        municipio_inicio: meta.municipio_inicio,
        espacio_natural: meta.espacio_natural,
        punto_inicio: toPointWkt(m.inicio),
        punto_fin: toPointWkt(m.fin),
        track: toLineStringWkt(m.track),
        circular: m.circular,
        distancia_km: m.distancia_km,
        desnivel_pos_m: m.desnivel_pos_m,
        desnivel_neg_m: m.desnivel_neg_m,
        altitud_min_m: m.altitud_min_m,
        altitud_max_m: m.altitud_max_m,
        pendiente_media_pct: m.pendiente_media_pct,
        pendiente_max_pct: m.pendiente_max_pct,
        duracion_estimada_min: m.duracion_estimada_min,
        duracion_metodo: "MIDE",
        elevacion_fuente: m.elevacion_fuente,
        dificultad,
        dificultad_tecnica: meta.dificultad_tecnica,
        esfuerzo_fisico: esfuerzo,
        tipo_terreno: meta.tipo_terreno,
        superficie_dominante: meta.superficie_dominante,
        exposicion_sol: meta.exposicion_sol,
        sombra_pct: meta.sombra_pct,
        agua_disponible: meta.agua_disponible,
        agua_notas: meta.agua_notas,
        cobertura_movil: meta.cobertura_movil,
        mejor_epoca: meta.mejor_epoca,
        meses_a_evitar: meta.meses_a_evitar,
        riesgos: meta.riesgos,
        apta_perros: meta.apta_perros,
        apta_ninos: meta.apta_ninos,
        orientacion_predominante: meta.orientacion_predominante,
        aparcamiento_desc: meta.aparcamiento_desc,
        aparcamiento_coste_eur: meta.aparcamiento_coste_eur,
        aparcamiento_plazas_aprox: meta.aparcamiento_plazas_aprox,
        transporte_publico: meta.transporte_publico,
        gpx_url: gpxUrl,
        fuente: meta.fuente,
        fuente_url: meta.fuente_url,
        licencia: meta.licencia,
        atribucion: meta.atribucion,
        verificada: meta.verificada,
        campos_pendientes: pendientes,
        estado: "publicada",
      };

      const perfilRows: Row[] = m.perfil.map((p) => ({ ...p }));
      const poiRows: Row[] = pois.map((p) => ({
        tipo: p.tipo,
        nombre: p.nombre,
        notas: p.notas,
        ubicacion: toPointWkt(p),
        distancia_desde_inicio_km: Math.round(p.km * 1000) / 1000,
        distancia_al_track_m: Math.round(p.distM * 10) / 10,
        fuente: p.fuente,
        osm_id: p.osm_id,
        verificado: false,
      }));
      const consejoRows: Row[] = consejos.map((c) => ({
        autor_nombre: "equipo",
        texto: c.texto,
        tipo: c.tipo,
        temporadas: c.temporadas,
        basado_en: c.basado_en,
        estado_moderacion: "aprobado",
        origen: c.origen,
        url_fuente: c.url_fuente,
      }));

      if (writer) {
        await writer.upsertRuta(row);
        await writer.replaceChildren(slug, perfilRows, poiRows, consejoRows);
      }

      informe.cargadas.push({
        slug,
        distancia_km: m.distancia_km,
        desnivel_pos_m: m.desnivel_pos_m,
        elevacion: m.elevacion_fuente,
        avisos: m.avisos,
      });
      if (pendientes.length) informe.incompletas.push({ slug, campos_pendientes: pendientes });
      console.log(
        `${m.distancia_km} km, +${m.desnivel_pos_m}/−${m.desnivel_neg_m} m, ${m.altitud_min_m}–${m.altitud_max_m} m, ${m.circular ? "circular" : "lineal"}, ${pois.length} POIs, ${consejos.length} consejos${m.avisos.length ? ` ⚠ ${m.avisos.join(" ")}` : ""}`,
      );
    } catch (e) {
      const motivo = e instanceof Error ? e.message : String(e);
      informe.pendientes.push({ slug, motivo });
      console.log(`PENDIENTE: ${motivo}`);
    }
  }

  await writer?.finish();
  writeFileSync(path.join(META_DIR, "_informe-ingesta.json"), JSON.stringify(informe, null, 2) + "\n");
  console.log(
    `\nInforme${dry ? " (dry-run)" : ""}: ${informe.cargadas.length} cargadas · ${informe.incompletas.length} con campos por revisar · ${informe.pendientes.length} pendientes → data/meta/_informe-ingesta.json`,
  );
  if (informe.pendientes.length) for (const p of informe.pendientes) console.log(`  - ${p.slug}: ${p.motivo}`);
}

main().catch((e: unknown) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
