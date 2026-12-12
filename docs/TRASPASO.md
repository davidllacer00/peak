# Traspaso del proyecto — estado a 11/12/2026

Todo lo hecho hasta ahora para el **Asesor de rutas de senderismo (Comunitat Valenciana)**: dónde está cada cosa, qué falta y cómo seguir desde otro ordenador.

---

## 1. Dónde está cada cosa

| Qué | Dónde | Estado |
|---|---|---|
| Código completo | GitHub privado: https://github.com/elenamoya-bit/asesor-rutas-senderismo (rama `main`) | ✅ Subido |
| Rutas descubiertas en OSM | En el repo: `data/catalogo-rutas.json` (23 rutas) y `data/meta/_candidatas.json` (124 candidatas) | ✅ Subido |
| GPX y métricas de cada ruta | `data/gpx/`, `data/meta/<slug>.json` | ⏳ Falta ejecutar la descarga (`routes:fetch`) |
| Base de datos | Supabase, ver §3 | ⏳ Esquema listo en el repo, **sin aplicar** |
| Despliegue web | Vercel, equipo "EMD" (`emd19`) | ⏳ Proyecto sin crear |
| Prompt para la compañera | `docs/prompt-companera.md` | ✅ |
| Documentación técnica | `README.md`, `docs/datos.md`, `docs/api.md` | ✅ |

**Nada importante se queda solo en el ordenador viejo.** Lo único que hay allí es la carpeta `Juanjo milla -APPP PEAK/asesor-rutas-senderismo/`, con una copia temporal (`_codigo.tar.gz`, `_sync/`, `data/`). Todo eso ya está en GitHub y se puede borrar.

### Historial de commits

```
a64256c docs: guía de traspaso y prompt para la compañera
76f80c9 feat(datos): descubrimiento reanudable y catálogo de 23 rutas reales de OSM
25d00c5 docs: documenta la API (parámetros, umbrales, errores y ejemplos curl)
aeb6a49 feat(api): endpoints weather, route, routes, tips y health
0f2a690 feat(ingesta): pipeline OSM → GPX → métricas → Supabase
8b68f01 feat(db): esquema Supabase con PostGIS, RLS, vistas y seed
1539865 chore: inicializa proyecto Next.js + TypeScript estricto
```

---

## 2. Qué está hecho (pasos 1–4 del prompt)

**Paso 1. Repo y estructura.** Next.js 16 + TypeScript estricto, ESLint (prohíbe `any`), `.env.example`, `.gitignore` (excluye `.env.local`), licencia MIT con la nota de ODbL y un README con las licencias de Open-Meteo y OSM. No hay ningún secreto en el historial (revisado).

**Paso 2. Esquema de Supabase.** Son 6 migraciones en `supabase/migrations/` más `supabase/seed.sql`:
- PostGIS, enums, 16 tablas (rutas, ruta_puntos, puntos_interes, consejos, consejo_votos, perfil_usuario, grupos, grupo_miembros, disponibilidad, salidas, salida_participantes, ejecuciones, catalogo_equipamiento, reglas_equipamiento, clima_cache, consultas_agente).
- RLS en todas las tablas. Vistas `v_rutas_resumen` y `v_rutas_ficha`, y vistas de analítica. RPC `buscar_rutas` y `disponibilidad_grupo`.
- Seed: 21 elementos de equipamiento y 26 reglas de "qué llevar".
- Probado desde cero en un Postgres 16 + PostGIS local, con todas las pruebas de `supabase/tests/` en verde.

**Paso 3. Rutas reales (en curso).**
- Fuentes: solo OpenStreetMap (Overpass y Waymarked Trails) con licencia ODbL. No se ha usado nada de Wikiloc, Komoot, AllTrails ni Strava.
- El pipeline está completo: descubrir → descargar el GPX → calcular métricas (haversine, desnivel suavizado y elevación de Open-Meteo si falta) → generar 2–3 consejos en tono "tío" → upsert por slug en Supabase.
- **Catálogo elegido (23 rutas):**

| Zona | Rutas |
|---|---|
| Penyagolosa | PR-CV 79 Llucena – Sant Joan de Penyagolosa · PR-V 66 Sant Joan por Monte Bovalar · Camí Natural Ruta dels Molins d'Aigua |
| Serra d'Espadà | PR-CV 320 Soneja – La Dehesa · SL-CV 29 Massís Campana-Torques · PR-CV 140 Aín – Suera por Benitandús |
| Serra Calderona | PR-CV 369 Estivella – Penya Roja · SL-CV 24 Senda Vella al Garbí · SL-CV 108 Sender de la Calderona |
| Alto Palancia | PR-CV 424 Baronía de Andilla · C1 Circular las Rozas |
| Desert de les Palmes | PR-CV 448 Tossals de Castelló · PR-CV 397.1 Carrerassa del Reboll |
| Rincón de Ademuz | 131.1 Cruz de los Tres Reinos · Ruta Regajo |
| Chulilla y Los Serranos | PR-CV 102 Embalse de Buseo · PR-CV 223 Sot de Chera – El Justal |
| Montgó | PR-CV 355 Xàbia – Montgó |
| Puig Campana y Aitana | PR-CV 45 Callosa d'En Sarrià – Confrides · PR-CV 289.1 Pujada Puigcampana · PR-CV 13 Finestrat – Polop |
| Serra de Mariola | PR-V 81 Vuelta a la Hoya por el Menejador · PR-CV 127.1 Camí dels Geladors |

- **Huecos marcados (no se han inventado datos):**
  - **Serra Gelada:** OSM no tiene ninguna ruta señalizada (PR/SL) como relación. Habría que buscar un GPX oficial con licencia abierta o dejarla fuera.
  - **Albufera y Devesa:** solo aparece un tramo de un GR de 67 km, que no sirve como ruta de un día.
  - "Cursa Vistabella" se descartó a mano porque es un recorrido de carrera, no una ruta de senderismo, y se sustituyó por la Ruta dels Molins d'Aigua.
  - Campos que OSM no da (aparcamiento, cobertura, apta para niños, mejor época…): quedan en `campos_pendientes` y con `verificada = false` para que el equipo los revise.

**Paso 4. API.** Endpoints `/api/weather`, `/api/route`, `/api/routes`, `/api/tips` y `/api/health`, con validación Zod, CORS, bloque `resumen`, caché de clima de 1 h y un máximo de 16 días. Documentados en `docs/api.md`. El build, el lint, el typecheck y los 11 tests pasan. **Falta probarlos contra la base de datos real**, que todavía no tiene datos.

---

## 3. Supabase: decisión pendiente

- El conector de Claude solo ve **tu organización**, "elenamoya-bit's Org" (plan gratuito), con el proyecto **"elenamoya-bit's Project"**: ref `esisdbsoirgkesemjhkw`, región eu-west-1 (Irlanda), Postgres 17. Está **vacío**: no se ha aplicado nada.
- La regla del equipo es tener **una sola base de datos**. Hay que decidir:
  - **Opción A:** usar tu proyecto (`esisdbsoirgkesemjhkw`) e invitar a tu compañera a tu organización.
  - **Opción B:** usar el de tu compañera. En ese caso, al conectar Supabase en Claude, en la pantalla "Authorize Claude" hay que elegir **su organización** en el desplegable.
- Cuando esté decidido, Claude aplica las 6 migraciones y el seed, y carga las rutas.

## 4. Vercel: pendiente

- Equipo "EMD" (slug `emd19`). El conector de Vercel funciona.
- No se pudo crear el proyecto porque la app de Vercel en GitHub no tiene acceso al repo privado. Hay que darle acceso en GitHub → Settings → Applications → Vercel → Repository access, o importarlo desde vercel.com/new.
- Variables de entorno: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` y `SUPABASE_SERVICE_ROLE_KEY` (esta última marcada como *Sensitive*, solo para el servidor).

---

## 5. Cómo seguir desde el ordenador nuevo

**El chat con Claude no depende del ordenador.** Se puede abrir desde claude.ai en cualquier sitio, y GitHub, Supabase y Vercel van por la cuenta, no por la máquina.

Lo único ligado al ordenador viejo era el acceso de Claude a una carpeta local, que se usaba para descargar de OpenStreetMap (desde la nube esas webs están bloqueadas). En el ordenador nuevo:

1. Instala la app de escritorio de Claude, abre este mismo chat y en el menú **+** elige **"Add folder"** con una carpeta de trabajo. Así Claude puede seguir descargando rutas.
2. O bien, a mano en tu terminal:

```bash
git clone https://github.com/elenamoya-bit/asesor-rutas-senderismo.git
cd asesor-rutas-senderismo
npm ci
cp .env.example .env.local        # y rellena las claves de Supabase (Settings → API)
npm run check && npm run test     # verifica que todo pasa

# Rutas (necesita internet "normal")
OSM_CONTACT=tu-email npm run routes:fetch    # descarga los GPX de las 23 rutas → data/gpx, data/meta
npm run routes:ingest -- --dry-run           # calcula métricas sin tocar la BD; revisa data/meta/_informe-ingesta.json
npm run routes:ingest                        # carga en Supabase (usa la service role de .env.local)
```

> `.env.local` **nunca** se sube a GitHub (ya está en `.gitignore`). Las claves se sacan del panel de Supabase.

---

## 6. Próximos pasos, en orden

1. **Decidir el proyecto de Supabase** (§3). Después, Claude aplica las migraciones y el seed.
2. **Descargar los GPX de las 23 rutas** (`routes:fetch`), revisar el informe y cargarlas (`routes:ingest`).
3. **Vercel:** dar acceso al repo, crear el proyecto, configurar las variables y desplegar.
4. **Probar `/api/weather` y `/api/route` con llamadas reales** y guardar las respuestas en `docs/respuestas-reales.md`.
5. Revisar a mano los `campos_pendientes` de cada ruta (aparcamiento, época, niños…) y marcar `verificada = true`.
6. Siguiente fase (fuera de este alcance): **agente de voz de ElevenLabs** sobre esta API, **landing** (la compañera) y un endpoint `/api/gear` que evalúe las reglas de equipamiento.
