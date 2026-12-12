# Unión de la web (peak-landing) y el motor — 12/12/2026

Copia local, sin subir a GitHub ni publicar.

## Qué se hizo
- Web: `app/` (portada y `/cuenta`), `components/`, `lib/peak/`.
- La web usa la API propia (`/api/routes`, `/api/route`); se quitaron las rutas inventadas.
- Variable de Supabase unificada: `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
- Añadida la migración `20261211164032_viajes.sql` (ya aplicada en el proyecto `peak`).
- `npm run check` (13 pruebas) y `npm run build` pasan.

## Pendiente
1. Aplicar las migraciones del motor y `seed.sql` en `peak` (`supabase db push --include-all`). Hay datos de prueba: no borrarlos.
2. Poner `SUPABASE_SERVICE_ROLE_KEY` en `.env.local` (a mano, nunca por chat).
3. Descargar y cargar las 23 rutas (`routes:fetch`, `routes:ingest`).
4. Subir al repo del equipo (hace falta invitación) y publicar en Vercel.
5. Probar voz, `crear_viaje` y pantallas privadas.

## Rutas en directo (12/12/2026)
- Si `/api/routes` falla o está vacía, la web usa `/api/vivo`: consulta Waymarked Trails (OpenStreetMap) sin guardar ficheros ni usar la base de datos (copia en memoria de un día).
- Sin dificultad, desnivel ni consejos. Archivos: `lib/peak/vivo.ts`, `app/api/vivo/route.ts` (nuevo en `app/api/`: avisar al equipo).
- Detectado: la dirección `.../geometry/gpx` que usa `scripts/fetch-osm-routes.ts` devuelve 404; arreglar antes de cargar el catálogo.
- Ampliado: además de las 23 elegidas, `/api/vivo` incluye las candidatas de `data/meta/_candidatas.json` sin los GR y de 1 a 30 km (84 en total el 12/12/2026). Añadido buscador por nombre o zona.
- Después se incluyeron también los senderos largos (GR o más de 30 km), marcados como "varios días" y con filtro propio: 118 rutas, 34 de varios días. Algunos salen de la Comunitat.
- Quitadas 14 rutas con más del 20 % fuera de la Comunitat (lista `FUERA` en `lib/peak/vivo.ts`).

## Asesor guiado

- Sección `#asesor`: cinco preguntas → `/api/asesor` (nuevo) → ruta, veredicto, tiempo y equipo. Sin base de datos ni IA de pago.
- Criterios en `lib/asesor.ts`. `data/reglas-equipamiento.json` se sacó de `supabase/seed.sql`: si cambian las reglas allí, hay que regenerarlo.
- Mide como mucho 8 rutas por consulta; las lineales se calculan ida y vuelta.
- El agente de voz de ElevenLabs no está conectado a esto.
- Las preguntas se contestan escribiendo; `lib/peak/entender.ts` interpreta la frase por palabras clave (sin IA). Los pueblos se buscan en Open-Meteo y se toma la zona más cercana.
- Las medidas de las rutas están precalculadas en `data/medidas-rutas.json` (`npx tsx scripts/medir-rutas.ts`, altitudes EU-DEM vía OpenTopoData), porque pedirlas en cada consulta agotaba el límite gratuito de Open-Meteo. Montgó y Albufera no tienen rutas medibles: se ofrece la zona más cercana.
- Tres páginas: `/` (asesor y, de momento, el chat de voz), `/que-es` (explicación) y `/rutas` (listado). Menú: Ruta para ti, ¿Qué es PEAK?, Ver todas las rutas y Mi PEAK.
- Voz unida al asesor: la portada usa el agente `NEXT_PUBLIC_ELEVENLABS_ASESOR_ID` (cuenta de David) con la herramienta de cliente `recomendar_ruta`. El chat de demostración con el agente del equipo pasa a `/que-es`. Al desplegar hay que añadir esa variable en Vercel.

## Rediseño visual (rama `design/starbucks`, 12-12-2026)
- Referencia: `DESIGN.md` (solo lenguaje visual; sin marca, logos ni tipografías propietarias).
- Colores, letra, radios y sombras: `app/globals.css`. Clases comunes: `btn btn-primary`, `btn btn-outline`, `ticket`, `field`, `eyebrow`, `badge`.
- Letras libres: Nunito Sans (títulos) y Atkinson Hyperlegible (texto).
- Para deshacerlo: volver a la rama `main`.
- Ajuste posterior (rama `design/aventurero`): se quedan los colores y vuelven las formas de antes (letras Young Serif, Anton y Caveat, bordes gruesos, sellos y grano de papel).

## Formato de app (rama `design/app`, 12-12-2026)
- Plan en `docs/diseno-app.md`. Barra inferior en móvil, ficha `/rutas/[id]`, seguimiento `/rutas/[id]/seguir`, favoritas (solo en el navegador) y descarga GPX.
- Fotos de la zona: Wikimedia Commons en directo, con autor y licencia.
- Perfiles de subida: `scripts/anadir-perfiles.ts` (Open-Meteo, Copernicus 90 m). No cambia distancia, desnivel ni tiempo ya medidos.
- Seguimiento probado con GPS simulado; falta probarlo andando con un móvil.
