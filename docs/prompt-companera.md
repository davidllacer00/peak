# Prompt para la compañera (Supabase + landing)

Pégalo entero en su Claude.

```
Contexto: estoy en un equipo de máster haciendo una app tipo Wikiloc que actúa como ASESOR de rutas de senderismo de la Comunitat Valenciana (el "familiar que lo sabe todo": recomienda rutas, mira el tiempo y te dice qué llevar). Yo me encargo de Supabase y de la landing (Vercel). La base técnica ya está hecha en el repo GitHub elenamoya-bit/asesor-rutas-senderismo (Next.js 16 + TypeScript + Supabase/PostGIS):
- supabase/migrations/  → esquema COMPLETO (rutas, puntos de interés, consejos, usuarios, grupos, disponibilidad, salidas, ejecuciones, equipamiento, caché de clima, log del agente) con RLS y vistas.
- supabase/seed.sql     → catálogo de equipamiento y reglas.
- app/api/              → endpoints /api/routes, /api/route, /api/weather, /api/tips, /api/health (los usará también el agente de ElevenLabs).
- docs/api.md y docs/datos.md → documentación.

Reglas del equipo (importante):
1. UNA sola base de datos para todo el equipo. No crees tablas a mano en el panel de Supabase: el esquema sale SIEMPRE de supabase/migrations. Si la landing necesita algo nuevo (p. ej. lista de espera), créalo como un archivo de migración NUEVO (supabase/migrations/<timestamp>_<nombre>.sql) con RLS activado (para una lista de espera: anon solo puede INSERT, nadie puede leer salvo service role).
2. Nunca uses la SUPABASE_SERVICE_ROLE_KEY en el navegador ni con prefijo NEXT_PUBLIC_. En cliente solo NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_ANON_KEY. Ningún secreto en el repo (.env.local está en .gitignore).
3. La landing vive en el MISMO repo y el MISMO proyecto de Vercel: sustituye app/page.tsx (ahora es una página de pruebas) y añade componentes en app/ o components/. No toques app/api/, lib/ ni las migraciones existentes; si necesitas cambiarlos, avisa.
4. Muestra datos reales llamando a nuestra API (p. ej. GET /api/routes?por_pagina=6 para rutas destacadas, GET /api/weather?slug=... para el tiempo). Si pones un mapa, usa Leaflet + teselas de OpenStreetMap con su atribución visible.
5. Atribuciones obligatorias en el pie de la landing: "Rutas: © colaboradores de OpenStreetMap (ODbL)" y "Tiempo: Open-Meteo.com (CC BY 4.0)". Open-Meteo es gratis solo para uso no comercial.
6. Tono del producto: cercano, de "tío que se la sabe", que da consejos con su porqué ("llévate el chubasquero, que a las 2 se pone feo…"), nunca porcentajes crudos.

Lo que necesito que hagas AHORA, paso a paso:
a) En Supabase: crea (o usa) la organización y el proyecto del equipo (región Europa, p. ej. eu-west/Frankfurt) e INVITA a mi compañera Elena a la organización con rol Administrator (Organization settings → Team → Invite) para que su Claude pueda aplicar las migraciones y cargar las rutas reales. Dime el nombre del proyecto y su "project ref".
b) En Vercel: importa el repo elenamoya-bit/asesor-rutas-senderismo (si no aparece, dale acceso a la app de Vercel en GitHub a ese repo) y añade las variables de entorno NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY y SUPABASE_SERVICE_ROLE_KEY (esta última como "Sensitive", solo servidor). Cada push a main se despliega solo.
c) Después, diseña la landing con este contenido: qué es el asesor, cómo funciona (busca ruta → mira el tiempo → te dice qué llevar → quedáis el grupo), rutas destacadas reales desde la API, y una llamada a la acción (lista de espera o "habla con el asesor", que más adelante abrirá el agente de voz de ElevenLabs).
Trabaja con commits pequeños (Conventional Commits) y verifica que `npm run check` y `npm run build` pasan antes de hacer push.
```
