# PEAK · traspaso para integrar la landing

Este documento va junto con **`peak-landing.zip`**. Puedes dárselo entero a tu asistente de código.

## 1. Qué es PEAK
Asesor de rutas de senderismo de la **Comunitat Valenciana**: el «tío que se las sabe todas» (Tío Pepe). Recomienda rutas, mira el tiempo y dice qué llevar. Estética retro de los 80.

## 2. Reglas del equipo
1. **Una sola base de datos.** Nada de tablas creadas a mano: el esquema sale de `supabase/migrations`. Lo nuevo va en un archivo de migración **nuevo**, con RLS. Para una lista de espera: `anon` solo `INSERT`; solo *service role* lee.
2. `SUPABASE_SERVICE_ROLE_KEY` nunca en el navegador ni con `NEXT_PUBLIC_`. Ningún secreto en el repo.
3. La landing va en el **mismo repo** (`elenamoya-bit/asesor-rutas-senderismo`) y el mismo proyecto de Vercel: sustituye `app/page.tsx` y añade en `app/` o `components/`. No tocar `app/api/`, `lib/` ni las migraciones existentes sin avisar.
4. Datos reales desde la API (p. ej. `GET /api/routes?por_pagina=6`, `GET /api/weather?slug=...`). Mapas con Leaflet + OpenStreetMap, atribución visible.
5. Pie de la landing: «Rutas: © colaboradores de OpenStreetMap (ODbL)» y «Tiempo: Open-Meteo.com (CC BY 4.0)». Open-Meteo es gratis solo para uso no comercial.
6. Tono cercano, consejos con su porqué, nunca porcentajes crudos.
7. Commits pequeños (Conventional Commits). `npm run check` y `npm run build` deben pasar antes de hacer push.

## 3. Estado actual

### Supabase
| | |
|---|---|
| Proyecto | `peak` |
| Project ref | `luutvbckrelxjywyilyz` |
| URL | `https://luutvbckrelxjywyilyz.supabase.co` |
| Clave pública (publishable) | `sb_publishable_tW2FQADD9UZTOUKxZI_uqw_6GVYXoYM` |
| Región | `eu-west-3` (París) |

- Aplicada **una** migración: `20261211164032_viajes` (tablas `trips` y `trip_items`, con RLS). Está en el zip.
- Hay 1 usuario y 1 viaje de prueba: no borrarlos sin preguntar.
- Se ha invitado a Elena a la organización (comprobar que el rol es **Administrator**). Ojo: en la organización actual también hay otros proyectos ajenos a PEAK; valorar una organización propia y transferir `peak`.
- Las migraciones del equipo **todavía no se han aplicado**.

### Landing (en el zip)
Hecha en un proyecto aparte, **sin haber visto el repo del equipo**.
- Portada completa, logo, mapa con Leaflet, SEO.
- Agente de ElevenLabs conectado: `agent_2401m9jzbrxdee293e0gp8frzmxy` (probado por escrito en local).
- Registro, «Mi PEAK», viajes con rutas, maleta, tiempo (Open-Meteo) y notas.
- Rutas de la portada: **datos DEMO inventados**.
- Lighthouse móvil de la portada antes de añadir cuentas y agente: 97 / 100 / 100 / 100.

**Sin probar:** voz, herramienta `crear_viaje`, aviso de destino fuera de la Comunitat y las pantallas privadas de viajes (revisión completa).

### Aún no hecho
Integración en el repo del equipo, Vercel, lista de espera.

## 4. Pasos

### A. Meter la landing en el repo
El zip usa `src/` (`src/app`, `src/components`, `src/lib`); el repo del equipo usa `app/` y `lib/`.

1. Crear una rama (p. ej. `feat/landing`).
2. Copiar `src/components` → `components/`, y de `src/app`: `page.tsx` (sustituye al actual), `cuenta/`, `icon.svg`, `opengraph-image.tsx`, `robots.ts`, `sitemap.ts`.
3. Fusionar `globals.css` y `layout.tsx` (fuentes y metadatos) con los existentes.
4. `src/lib/*` choca con su `lib/`: ponerlo en una carpeta propia (p. ej. `components/peak/`) y ajustar los imports `@/lib/...`.
5. Fusionar `package.json`; añadir `leaflet`, `react-leaflet`, `@elevenlabs/client`, `@supabase/supabase-js` si faltan, y Tailwind 4.
6. **API:** `lib/api.ts` y `lib/types.ts` de la landing son una propuesta. Adaptarlos a `docs/api.md` del equipo, borrar `demo-data.ts` y usar sus endpoints.
7. **Variable de la clave:** la landing usa `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`; el equipo usa `NEXT_PUBLIC_SUPABASE_ANON_KEY`. Cambiarlo en `supabase.ts` (la publishable vale como valor).

### B. Base de datos
1. Copiar `supabase/migrations/20261211164032_viajes.sql` al repo **sin cambiarle el nombre**: ya está aplicada.
2. Revisar si `trips` / `trip_items` duplican sus tablas de salidas, usuarios o equipamiento. Si es así, decidirlo en equipo antes de seguir.
3. Aplicar las migraciones del equipo y `seed.sql`. Si la CLI se queja del orden porque son anteriores a la de viajes: `supabase db push --include-all`.
4. Lista de espera, si se quiere: migración nueva.

### C. Vercel
1. Importar el repo. Lo tiene que hacer la dueña del repo, que es quien puede dar acceso a la app de Vercel en GitHub.
2. Variables de entorno:

| Variable | Valor |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | la URL de arriba |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | la clave pública de arriba |
| `SUPABASE_SERVICE_ROLE_KEY` | del panel de Supabase, marcada **Sensitive**. Pegarla a mano, no enviarla por chat |
| `NEXT_PUBLIC_ELEVENLABS_AGENT_ID` | `agent_2401m9jzbrxdee293e0gp8frzmxy` |
| `NEXT_PUBLIC_SITE_URL` | la URL final de la web |

3. Cada push a `main` se despliega solo.
4. En Supabase → Authentication → URL Configuration: añadir la URL de la web y `/cuenta`. Para la demo, *Confirm email* desactivado o SMTP propio.

### D. ElevenLabs
- Agente público, con el dominio de la web en la *allowlist* y el override **Text only** permitido.
- Crear la *client tool* `crear_viaje` (con espera de respuesta): `destino` (obligatorio), `fecha_inicio` y `fecha_fin` (AAAA-MM-DD), `transporte` (`coche` / `transporte_publico`), `litros` (número).
- Quitar la presentación duplicada del primer mensaje.
