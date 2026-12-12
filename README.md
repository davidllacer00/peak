# Asesor de rutas de senderismo · Comunitat Valenciana

> No vendemos datos, vendemos **criterio**. Es el familiar que se las sabe todas:
> «Llévate el chubasquero, que a las 2 se pone feo; si bajas mojado te enfrías en el
> coche y te comes tres días de resfriado».

Este repositorio es la **base técnica** del producto (práctica de IA del máster):

- **Base de datos** en Supabase (Postgres + PostGIS), con un esquema pensado para recomendar,
  personalizar y analizar.
- **Pipeline de ingesta** de rutas reales: OpenStreetMap → GPX → métricas calculadas → Supabase.
- **API** (Next.js Route Handlers, desplegable en Vercel). Será el conjunto de *tools* del futuro
  agente conversacional de ElevenLabs. Devuelve JSON compacto y orientado a decisión.

Todavía no están hechos la landing, el agente de ElevenLabs, las alertas ni la integración con
Google Calendar. La arquitectura ya está preparada para enchufarlos.

> **¿Retomas el proyecto?** Empieza por [docs/TRASPASO.md](docs/TRASPASO.md): estado, pendientes y cómo seguir.

## Qué hace (visión completa)

| Capacidad | Estado | Dónde vive |
|---|---|---|
| Buscar rutas por km, desnivel, dificultad, terreno o cercanía | ✅ | `GET /api/routes`, RPC `buscar_rutas` |
| Ficha de ruta con puntos de interés, consejos y GPX | ✅ | `GET /api/route` |
| Tiempo para la franja de la salida (lluvia, viento, UV, luz, frío arriba) | ✅ | `GET /api/weather` |
| Consejos de la comunidad y del equipo | ✅ | `GET /api/tips`, tabla `consejos` |
| «Este sábado podéis salir todos» | 🟡 datos + RPC listos | `disponibilidad`, RPC `disponibilidad_grupo` |
| Qué llevar (calzado, chubasquero, crema…) | 🟡 reglas en BD | `catalogo_equipamiento`, `reglas_equipamiento` |
| Aprender de las rutas hechas | 🟡 esquema listo | `ejecuciones` y vistas analíticas |
| Agente de voz (ElevenLabs) y landing (Vercel) | ⏳ siguiente fase | — |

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
cp .env.example .env.local          # y rellena las claves de Supabase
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
