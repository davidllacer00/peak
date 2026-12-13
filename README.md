# Asesor de rutas de senderismo · Comunitat Valenciana

> No vendemos datos, vendemos **criterio**. Es el familiar que se las sabe todas:
> «Llévate el chubasquero, que a las 2 se pone feo; si bajas mojado te enfrías en el
> coche y te comes tres días de resfriado».

**PEAK** es la web del proyecto (práctica de IA del máster): explorar rutas reales, preguntar al
Tío Pepe (agente de ElevenLabs, por chat o voz), planificar salidas y compartirlas.

> **¿Retomas el proyecto?** Empieza por [docs/PEAK-TRASPASO.md](docs/PEAK-TRASPASO.md) y [PROGRESS.md](PROGRESS.md).

## Qué es real y qué es de ejemplo

| Parte | Estado |
|---|---|
| Rutas, mapas y medidas | Reales (OpenStreetMap), leídas de `data/` |
| Tiempo y recomendación de equipo | Real (Open-Meteo) |
| Tío Pepe (chat y voz) | Real (ElevenLabs) |
| Cuentas y viajes | Reales (Supabase) |
| Preferencias, favoritas y planificaciones | Se guardan en el navegador |
| Comunidad, mensajes, publicaciones, actividad y logros | De ejemplo, marcados como DEMO, en el navegador |

**Pendiente:** las migraciones del catálogo de rutas (`supabase/migrations`) no están aplicadas en
el proyecto de Supabase compartido. Por eso `/api/routes` y `/api/route` devuelven error y
`/api/health` no lo detecta.

## Stack

- Next.js 16 (App Router) + TypeScript estricto · Zod · `@supabase/supabase-js`
- Supabase (Postgres 15+ con PostGIS), migraciones en `supabase/migrations`
- Open-Meteo (tiempo y elevación, sin clave) · OpenStreetMap (Overpass, Waymarked Trails)

## Estructura

```
app/api/            weather · route · routes · tips · health   (Route Handlers)
lib/                geo, gpx, métricas de ruta, clima, clientes, esquemas Zod
scripts/            discover-osm-routes · fetch-osm-routes · ingest-routes
data/gpx/           GPX de cada ruta (<slug>.gpx)
data/meta/          campos manuales (<slug>.json) + datos OSM (<slug>.osm.json) + informes
supabase/           migrations/ · seed.sql · tests/
docs/               api.md (endpoints con ejemplos) · datos.md (modelo y decisiones)
```

## Puesta en marcha

```bash
npm install
cp .env.example .env.local          # y rellena las claves de Supabase y los agentes de ElevenLabs
npm run dev                         # http://localhost:3000
npm run check                       # lint + typecheck + tests
```

### Base de datos

```bash
supabase link --project-ref <ref>
supabase db push                    # aplica supabase/migrations
psql "$DB_URL" -f supabase/seed.sql # catálogo de equipamiento y reglas
# En local (Docker): supabase db reset  → migraciones + seed desde cero
# Sin Docker: supabase/tests/reset-local.sh contra cualquier Postgres 15+ con PostGIS
```

### Cargar rutas reales

```bash
npm run routes:discover -- --seleccionar   # busca PR/SL en OSM por zonas → data/catalogo-rutas.json
npm run routes:fetch                       # GPX + municipio + terreno + POIs reales
npm run routes:ingest -- --dry-run         # calcula métricas e informa
npm run routes:ingest                      # carga en Supabase (upsert por slug)
```

Si una ruta no se puede descargar, aparece en `data/meta/_pendientes-descarga.json`. Su GPX se
puede aportar a mano en `data/gpx/<slug>.gpx`, junto con su `data/meta/<slug>.json`.

## Seguridad

- **Ningún secreto en el repo.** `.env.local` está en `.gitignore`. La *service role key* solo se
  usa en scripts y en el servidor (`lib/supabase.ts` importa `server-only`). Nunca lleva el
  prefijo `NEXT_PUBLIC_`.
- RLS activado en todas las tablas. El catálogo es de lectura pública y los datos personales solo
  los ve su dueño o su grupo.

## Licencias y atribución (obligatorio leer)

- **OpenStreetMap**: los datos de rutas, puntos de interés y terreno son © colaboradores de
  OpenStreetMap, con licencia **ODbL 1.0**. Hay que **mostrar la atribución** allí donde se
  muestren, y la API la devuelve en cada respuesta (`atribucion`, `meta.fuentes`).
- **Open-Meteo**: gratuito **solo para uso no comercial** (para la práctica vale). Si el producto
  se comercializa, hay que contratar su plan de pago (`OPEN_METEO_BASE_URL` permite cambiar de
  host). Los datos tienen licencia CC BY 4.0.
- No se hace *scraping* de Wikiloc, Komoot, AllTrails ni Strava: incumpliría sus términos.
- El código es MIT (`LICENSE`).
